// State between hook calls, per session: state/<session_id>/.
// checked/<sha1 of path>.json   { path, sha256 } - content already checked
// prompts/<prompt_id>.json      { prompt }       - the user message of a turn
// calls/<prompt_id>/<id>.json   { tool_name, tool_input } - tool calls of a turn
// consent/<prompt_id>/<check>.json { at } - a protected change of this check ran in the turn
// stop-block-main.json, stop-block-<agent_id>.json { signature } - last Stop block
// Every write goes to a temporary file and is renamed: hooks run in parallel.
import { mkdirSync, writeFileSync, renameSync, readFileSync, existsSync, readdirSync, statSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { stateDir } from "./paths.mjs";
import { sha1 } from "./content.mjs";

function safeName(value) {
  return String(value || "none").replace(/[^A-Za-z0-9._-]/g, "_");
}

export function sessionDir(sessionId) {
  return join(stateDir(), safeName(sessionId));
}

export function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(value));
  renameSync(tmp, path);
}

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

export function recordChecked(sessionId, rel, hash) {
  writeJsonAtomic(join(sessionDir(sessionId), "checked", `${sha1(rel)}.json`), { path: rel, sha256: hash });
}

export function checkedHash(sessionId, rel) {
  const data = readJson(join(sessionDir(sessionId), "checked", `${sha1(rel)}.json`));
  return data ? data.sha256 : null;
}

export function recordPrompt(sessionId, promptId, prompt) {
  const path = join(sessionDir(sessionId), "prompts", `${safeName(promptId)}.json`);
  if (existsSync(path)) return false;
  writeJsonAtomic(path, { prompt });
  return true;
}

export function readPrompt(sessionId, promptId) {
  const data = readJson(join(sessionDir(sessionId), "prompts", `${safeName(promptId)}.json`));
  return data ? data.prompt : null;
}

const LARGE_FIELDS = new Set(["content", "old_string", "new_string"]);

// Keeps scalar tool_input fields; long strings are cut, file contents dropped.
export function compactToolInput(toolInput) {
  const out = {};
  for (const [key, value] of Object.entries(toolInput || {})) {
    if (LARGE_FIELDS.has(key)) continue;
    if (typeof value === "string") out[key] = value.length > 2000 ? value.slice(0, 2000) : value;
    else if (typeof value === "number" || typeof value === "boolean") out[key] = value;
  }
  return out;
}

export function recordCall(sessionId, promptId, toolUseId, toolName, toolInput) {
  const id = safeName(toolUseId || `${Date.now()}-${process.pid}`);
  writeJsonAtomic(join(sessionDir(sessionId), "calls", safeName(promptId), `${id}.json`), {
    tool_name: toolName,
    tool_input: compactToolInput(toolInput),
  });
}

export function readCalls(sessionId, promptId) {
  const dir = join(sessionDir(sessionId), "calls", safeName(promptId));
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => readJson(join(dir, f)))
    .filter(Boolean);
}

// A protected change that ran (PostToolUse) is the user's consent for the rest of the turn.
export function recordConsent(sessionId, promptId, checkName) {
  writeJsonAtomic(join(sessionDir(sessionId), "consent", safeName(promptId), `${safeName(checkName)}.json`), { at: Date.now() });
}

export function hasConsent(sessionId, promptId, checkName) {
  return existsSync(join(sessionDir(sessionId), "consent", safeName(promptId), `${safeName(checkName)}.json`));
}

export function stopBlockPath(sessionId, agentId) {
  return join(sessionDir(sessionId), agentId ? `stop-block-${safeName(agentId)}.json` : "stop-block-main.json");
}

export function readStopSignature(sessionId, agentId) {
  const data = readJson(stopBlockPath(sessionId, agentId));
  return data ? data.signature : null;
}

export function saveStopSignature(sessionId, agentId, signature) {
  writeJsonAtomic(stopBlockPath(sessionId, agentId), { signature });
}

// Removes session folders that have not changed for more than `days` days.
export function cleanupOldSessions(days = 7) {
  const root = stateDir();
  if (!existsSync(root)) return 0;
  const limit = Date.now() - days * 24 * 3600 * 1000;
  let removed = 0;
  for (const name of readdirSync(root)) {
    if (["selftest", "download"].includes(name) || name.startsWith("baseline-")) continue;
    const path = join(root, name);
    try {
      const info = statSync(path);
      if (!info.isDirectory()) continue;
      let latest = info.mtimeMs;
      for (const child of readdirSync(path)) {
        latest = Math.max(latest, statSync(join(path, child)).mtimeMs);
      }
      if (latest < limit) {
        rmSync(path, { recursive: true, force: true });
        removed++;
      }
    } catch {
      // A parallel hook may have removed it already.
    }
  }
  return removed;
}
