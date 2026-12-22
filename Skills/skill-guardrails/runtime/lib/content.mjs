// File content for checks: "before" and "after" of a Write or Edit, line numbers,
// binary detection, hashing, and running content checks batched by kind.
import { readFileSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { globMatch } from "./paths.mjs";
import { KIND_META } from "./registry.mjs";

export function readText(abs) {
  try {
    if (!existsSync(abs) || !statSync(abs).isFile()) return null;
    return readFileSync(abs, "utf8");
  } catch {
    return null;
  }
}

export function isBinaryBuffer(buffer) {
  const limit = Math.min(buffer.length, 8192);
  for (let i = 0; i < limit; i++) if (buffer[i] === 0) return true;
  return false;
}

export function isBinaryFile(abs) {
  try {
    return isBinaryBuffer(readFileSync(abs));
  } catch {
    return false;
  }
}

export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function sha1(text) {
  return createHash("sha1").update(text).digest("hex");
}

// "Before" is the file on disk (empty when there is none). "After" is what the tool
// would write. For Edit, when old_string is not in the file, content checks are
// skipped: the tool refuses such an edit itself.
export function writeTexts(toolName, toolInput, abs) {
  const disk = readText(abs);
  const exists = disk !== null;
  const before = disk === null ? "" : disk;
  if (toolName === "Write") {
    return { exists, before, after: typeof toolInput.content === "string" ? toolInput.content : "", skip: false };
  }
  const oldString = typeof toolInput.old_string === "string" ? toolInput.old_string : "";
  const newString = typeof toolInput.new_string === "string" ? toolInput.new_string : "";
  if (oldString === "" || !before.includes(oldString)) return { exists, before, after: before, skip: true };
  const after = toolInput.replace_all ? before.split(oldString).join(newString) : replaceFirst(before, oldString, newString);
  return { exists, before, after, skip: false };
}

function replaceFirst(text, search, replacement) {
  const index = text.indexOf(search);
  return text.slice(0, index) + replacement + text.slice(index + search.length);
}

// 1-based line number of a character index.
export function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

// Character index of a 1-based line and 1-based column.
export function offsetOf(text, line, column) {
  let current = 1;
  let index = 0;
  while (current < line && index < text.length) {
    const next = text.indexOf("\n", index);
    if (next === -1) return text.length;
    index = next + 1;
    current++;
  }
  return Math.min(text.length, index + Math.max(0, (column || 1) - 1));
}

// Source text between two 1-based positions; end column is exclusive.
export function sliceRange(text, line, column, endLine, endColumn) {
  if (!line || !endLine) return null;
  const start = offsetOf(text, line, column);
  const end = offsetOf(text, endLine, endColumn);
  return end > start ? text.slice(start, end) : null;
}

const SHEBANG_SHELL = /^#!.*\b(ba)?sh\b/;

export function hasShellShebang(text) {
  const firstLine = (text || "").split("\n", 1)[0];
  return SHEBANG_SHELL.test(firstLine);
}

// Does a content check apply to this project-relative path? A shellcheck record whose
// paths cover "**/*.sh" also applies to files without an extension that start with a
// shell shebang.
export async function pathApplies(check, rel, afterText) {
  const a = check.appliesTo;
  if (a.exceptPaths.length && (await globMatch(a.exceptPaths, rel))) return false;
  if (await globMatch(a.paths, rel)) return true;
  const name = rel.split("/").pop();
  if (KIND_META[check.kind]?.shebang && a.paths.includes("**/*.sh") && !name.includes(".") && hasShellShebang(afterText)) return true;
  return false;
}

const kindModules = new Map();

async function kindModule(kind) {
  if (!kindModules.has(kind)) kindModules.set(kind, await import(`./kinds/${kind}.mjs`));
  return kindModules.get(kind);
}

// Runs content checks on one file. Checks of one linter kind share one linter run.
// Returns { results: Map(name -> { check, before: [], after: [] }), failures: [] }.
export async function runContentChecks(checks, ctx, file) {
  const results = new Map();
  const failures = [];
  const byKind = new Map();
  for (const check of checks) {
    if (!byKind.has(check.kind)) byKind.set(check.kind, []);
    byKind.get(check.kind).push(check);
  }
  for (const [kind, group] of byKind) {
    try {
      const mod = await kindModule(kind);
      const out = await mod.lintContent(group, ctx, file);
      for (const [name, value] of out.results) results.set(name, value);
      for (const failure of out.failures || []) failures.push(failure);
    } catch (error) {
      for (const check of group) failures.push({ check, message: error.message });
    }
  }
  return { results, failures };
}
