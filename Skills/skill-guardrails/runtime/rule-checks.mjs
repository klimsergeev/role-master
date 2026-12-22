#!/usr/bin/env node
// Rule checks launcher: one entry point for every Claude Code hook event.
//   node rule-checks.mjs hook    - hook input on stdin, decision JSON on stdout
//   node rule-checks.mjs health  - health JSON on stdout
// The exit code is always 0: decisions travel only in JSON fields. Any unexpected
// error becomes a systemMessage and never blocks the call.
//
// Environment for self-tests: RULE_CHECKS_ONLY (run one record), RULE_CHECKS_FORCE_SEVERITY
// (override severity), RULE_CHECKS_STATE_DIR (state folder instead of state/).
import { readStdinJson } from "./lib/input.mjs";
import { projectRoot, CHECKS_DIR, PROBE_REL, locate, samePath, isSkillOwnPath, globMatch } from "./lib/paths.mjs";
import { loadRegistry, runnableChecks, checkEvents, checkTools, KIND_META, effectiveSeverity } from "./lib/registry.mjs";
import { makeContext } from "./lib/templates.mjs";
import { writeTexts, pathApplies, runContentChecks, sha256, readText, isBinaryFile } from "./lib/content.mjs";
import { newViolations } from "./lib/ratchet.mjs";
import * as state from "./lib/state.mjs";
import { preToolUseOutput, stopOutput, decisionOf } from "./lib/output.mjs";
import { health, problems } from "./lib/health.mjs";
import { gitTop, changedFiles, headContent, SWEEP_LIMIT } from "./lib/sweep.mjs";
import { join } from "node:path";

const kindModules = new Map();

async function kindModule(kind) {
  if (!kindModules.has(kind)) kindModules.set(kind, await import(`./lib/kinds/${kind}.mjs`));
  return kindModules.get(kind);
}

function toolMatches(check, toolName) {
  const tools = checkTools(check);
  return !tools || tools.includes(toolName);
}

function isContentCheck(check, file) {
  if (KIND_META[check.kind].content) return true;
  return check.kind === "custom-script" && check.params.ratchet === true && Boolean(file);
}

function addEntry(entries, check, violations) {
  if (!violations.length) return;
  const existing = entries.find((e) => e.check.name === check.name);
  if (existing) existing.violations.push(...violations);
  else entries.push({ check, severity: effectiveSeverity(check), violations: [...violations] });
}

function baseContext(input, root, registry) {
  const toolInput = input.tool_input || {};
  return {
    root,
    checksDir: CHECKS_DIR,
    registry,
    input,
    event: input.hook_event_name,
    toolName: input.tool_name,
    toolInput,
    agentType: input.agent_type || null,
    agentId: input.agent_id || null,
    sessionId: input.session_id || "no-session",
    promptId: input.prompt_id || "no-prompt",
    templateCtx: makeContext({
      projectRoot: root,
      agentType: input.agent_type,
      mainSessionName: registry.mainSessionName,
      subagentType: input.tool_name === "Agent" ? toolInput.subagent_type : null,
    }),
  };
}

// Path of the call for path-based checks: file_path of Write, Edit, Read; path of Glob, Grep.
function callLocation(ctx) {
  const ti = ctx.toolInput;
  const raw = ti.file_path ?? ti.path ?? null;
  return raw ? locate(ctx.root, raw) : null;
}

// protect-paths with consentPerTurn: one approved change lets the rest of the turn go.
function consentPerTurn(check) {
  return check.kind === "protect-paths" && check.params.consentPerTurn === true;
}

function hasTurnConsent(ctx, check) {
  return consentPerTurn(check) && Boolean(ctx.input.prompt_id) && state.hasConsent(ctx.sessionId, ctx.promptId, check.name);
}

// PostToolUse comes only after a call ran, so a protected change seen here was approved.
async function onPostToolUse(ctx) {
  if (!ctx.input.prompt_id) return {};
  const checks = runnableChecks(ctx.registry, ctx.agentType).filter(
    (c) => consentPerTurn(c) && toolMatches(c, ctx.toolName),
  );
  if (!checks.length) return {};
  const loc = callLocation(ctx);
  const call = { toolName: ctx.toolName, toolInput: ctx.toolInput, file: loc };
  const mod = await kindModule("protect-paths");
  for (const check of checks) {
    if ((await mod.evaluate(check, ctx, call)).length) state.recordConsent(ctx.sessionId, ctx.promptId, check.name);
  }
  return {};
}

async function onPreToolUse(ctx) {
  const { toolName, toolInput } = ctx;
  const checks = runnableChecks(ctx.registry, ctx.agentType).filter(
    (c) => checkEvents(c).includes("PreToolUse") && toolMatches(c, toolName),
  );
  let file = null;
  if ((toolName === "Write" || toolName === "Edit") && toolInput.file_path) {
    const loc = locate(ctx.root, toolInput.file_path);
    if (loc) {
      const texts = writeTexts(toolName, toolInput, loc.abs);
      file = { ...loc, ...texts, beforeExists: texts.exists };
    }
  }
  const where = file || callLocation(ctx);
  const ownPath = where && where.rel ? await isSkillOwnPath(where.rel) : false;
  const call = { toolName, toolInput, file };
  const entries = [];
  const failures = [];
  const contentChecks = [];

  for (const check of checks) {
    const meta = KIND_META[check.kind];
    if (check.kind !== "protect-paths" && ownPath && (meta.pathBased || meta.content)) continue;
    if (hasTurnConsent(ctx, check)) continue;
    if (isContentCheck(check, file)) {
      if (!file || !file.rel || file.skip) continue;
      if (!(await pathApplies(check, file.rel, file.after))) continue;
      contentChecks.push(check);
      continue;
    }
    if (meta.pathBased) {
      if (!where) continue;
      if (where.rel !== null) {
        const a = check.appliesTo;
        if (a.exceptPaths.length && (await globMatch(a.exceptPaths, where.rel))) continue;
        if (!(await globMatch(a.paths, where.rel))) continue;
      } else if (check.kind !== "path-scope") {
        continue;
      }
    }
    try {
      const mod = await kindModule(check.kind);
      addEntry(entries, check, await mod.evaluate(check, ctx, call));
    } catch (error) {
      failures.push({ check, message: error.message });
    }
  }

  if (contentChecks.length) {
    const { results, failures: contentFailures } = await runContentChecks(contentChecks, ctx, file);
    failures.push(...contentFailures);
    for (const { check, before, after } of results.values()) addEntry(entries, check, newViolations(before, after));
  }
  // In auto mode a SubagentHandback call shows no permission prompt and runs anyway,
  // so "ask" there would say nothing: it is given to Claude as context instead.
  if (toolName === "SubagentHandback") {
    for (const e of entries) if (e.severity === "ask") e.severity = "report";
  }

  const out = preToolUseOutput(entries, failures);
  if (decisionOf(out) !== "deny") {
    state.recordCall(ctx.sessionId, ctx.promptId, ctx.input.tool_use_id, toolName, toolInput);
    if (file && file.rel && !file.skip) state.recordChecked(ctx.sessionId, file.rel, sha256(file.after));
  }
  return out;
}

// Files changed in the working copy since HEAD that this session has not checked yet.
async function sweepCandidates(ctx, top) {
  const out = [];
  for (const f of changedFiles(ctx.root, top)) {
    if (await isSkillOwnPath(f.rel)) continue;
    if (isBinaryFile(f.abs)) continue;
    const text = readText(f.abs);
    if (text === null) continue;
    const hash = sha256(text);
    if (state.checkedHash(ctx.sessionId, f.rel) === hash) continue;
    out.push({ ...f, text, hash });
  }
  return out;
}

async function sweep(ctx, checks) {
  const result = { entries: [], failures: [], files: [], overflow: 0 };
  const top = gitTop(ctx.root);
  if (!top) return result;
  let candidates = await sweepCandidates(ctx, top);
  if (candidates.length > SWEEP_LIMIT) {
    result.overflow = candidates.length - SWEEP_LIMIT;
    candidates = candidates.slice(0, SWEEP_LIMIT);
  }
  for (const c of candidates) {
    result.files.push(c);
    const applicable = [];
    for (const check of checks) if (await pathApplies(check, c.rel, c.text)) applicable.push(check);
    if (!applicable.length) continue;
    const head = headContent(top, c.fromTop);
    const file = { rel: c.rel, abs: c.abs, before: head ?? "", after: c.text, beforeExists: head !== null };
    const { results, failures } = await runContentChecks(applicable, ctx, file);
    result.failures.push(...failures);
    for (const { check, before, after } of results.values()) addEntry(result.entries, check, newViolations(before, after));
  }
  return result;
}

async function onStop(ctx) {
  const isSubagent = ctx.event === "SubagentStop";
  // An intermediate stop: the main session waits for a background subagent or workflow.
  if (!isSubagent && Array.isArray(ctx.input.background_tasks) && ctx.input.background_tasks.length) return {};
  // Internal agents of Claude Code (prompt suggestions, /btw) stop with an empty agent_type.
  if (isSubagent && ctx.input.agent_type === "") return {};
  const checks = runnableChecks(ctx.registry, ctx.agentType).filter((c) =>
    checkEvents(c).includes(ctx.event),
  );
  const entries = [];
  const failures = [];
  const call = { toolName: null, toolInput: {}, file: null };
  for (const check of checks) {
    if (KIND_META[check.kind].content) continue;
    if (check.kind === "turn-requires-tool-call" && isSubagent) continue;
    try {
      const mod = await kindModule(check.kind);
      addEntry(entries, check, await mod.evaluate(check, ctx, call));
    } catch (error) {
      failures.push({ check, message: error.message });
    }
  }
  let swept = { entries: [], failures: [], files: [], overflow: 0 };
  if (!isSubagent && ctx.registry.sweepOnStop !== false) {
    const contentChecks = checks.filter((c) => KIND_META[c.kind].content);
    if (contentChecks.length) swept = await sweep(ctx, contentChecks);
  }
  for (const e of swept.entries) addEntry(entries, e.check, e.violations);
  failures.push(...swept.failures);

  const blockKeys = entries.filter((e) => e.severity === "block").flatMap((e) => e.violations.map((v) => v.key));
  const signature = blockKeys.sort().join("\n");
  const agentKey = isSubagent ? ctx.agentId || "subagent" : null;
  const saved = state.readStopSignature(ctx.sessionId, agentKey);
  const res = stopOutput(ctx.event, entries, failures, {
    stopHookActive: Boolean(ctx.input.stop_hook_active),
    sameAsLastBlock: Boolean(signature) && signature === saved,
  });
  if (res.blocked) {
    state.saveStopSignature(ctx.sessionId, agentKey, signature);
  } else {
    for (const f of swept.files) state.recordChecked(ctx.sessionId, f.rel, f.hash);
  }
  if (swept.overflow) {
    const note = `Проверка правил: изменённых файлов больше ${SWEEP_LIMIT}; проверены ${SWEEP_LIMIT}, ещё ${swept.overflow} не проверены.`;
    res.output.systemMessage = res.output.systemMessage ? `${res.output.systemMessage}\n${note}` : note;
  }
  return res.output;
}

function onUserPromptSubmit(ctx) {
  const prompt = ctx.input.prompt;
  if (typeof prompt !== "string") return {};
  const head = prompt.trimStart();
  // A subagent report and a background task notification arrive as UserPromptSubmit too.
  if (head.startsWith("<agent-message") || head.startsWith("<task-notification>")) return {};
  state.recordPrompt(ctx.sessionId, ctx.promptId, prompt);
  return {};
}

// Dirty files present when the session starts are not this session's changes.
async function rememberDirtyFiles(input, root, registry) {
  if (!registry || registry.sweepOnStop === false) return;
  const top = gitTop(root);
  if (!top) return;
  const sessionId = input.session_id || "no-session";
  for (const f of changedFiles(root, top)) {
    if (isBinaryFile(f.abs)) continue;
    const text = readText(f.abs);
    if (text !== null && state.checkedHash(sessionId, f.rel) === null) state.recordChecked(sessionId, f.rel, sha256(text));
  }
}

async function onSessionStart(input, root, registry, registryError) {
  try {
    state.cleanupOldSessions(7);
  } catch {
    // cleanup is best effort
  }
  try {
    await rememberDirtyFiles(input, root, registry);
  } catch {
    // the safety net then also sees older uncommitted changes
  }
  const st = health(registry, registryError);
  if (st.ok) return {};
  const { facts, fixes } = problems(st);
  return {
    systemMessage: `Проверка правил: проверки работают не полностью. ${facts.join(" ")} Починить: ${fixes.join("; ")}.`,
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: `Rule checks status: ${facts.join(" ")} Checks that need the missing parts do not run in this session.`,
    },
  };
}

async function handle(input) {
  const event = input.hook_event_name;
  const root = projectRoot(input);
  if (event === "PreToolUse" && ["Read", "Write", "Edit"].includes(input.tool_name)) {
    const filePath = (input.tool_input || {}).file_path;
    if (filePath && samePath(locate(root, filePath)?.abs, join(root, PROBE_REL))) {
      const agent = input.agent_type || "none (main session)";
      return {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: `Rule checks are active. agent_type: ${agent}.`,
        },
      };
    }
  }
  const { registry, error } = loadRegistry();
  if (event === "SessionStart") return onSessionStart(input, root, registry, error);
  if (!registry) return { systemMessage: `Проверка правил: ${error}. Проверки в этом вызове не выполнялись.` };
  const ctx = baseContext(input, root, registry);
  if (event === "PreToolUse") return onPreToolUse(ctx);
  if (event === "PostToolUse") return onPostToolUse(ctx);
  if (event === "Stop" || event === "SubagentStop") return onStop(ctx);
  if (event === "UserPromptSubmit") return onUserPromptSubmit(ctx);
  return {};
}

async function main() {
  const command = process.argv[2];
  if (command === "health") {
    const { registry, error } = loadRegistry();
    process.stdout.write(`${JSON.stringify(health(registry, error))}\n`);
    return;
  }
  if (command !== "hook") {
    process.stderr.write("usage: node rule-checks.mjs hook|health\n");
    return;
  }
  let out;
  try {
    out = await handle(readStdinJson());
  } catch (error) {
    out = { systemMessage: `Проверка правил: запускатель упал: ${error && error.message ? error.message : String(error)}` };
  }
  if (out && Object.keys(out).length) process.stdout.write(JSON.stringify(out));
}

process.exitCode = 0;
main().catch((error) => {
  process.stdout.write(JSON.stringify({ systemMessage: `Проверка правил: запускатель упал: ${error && error.message ? error.message : String(error)}` }));
});
