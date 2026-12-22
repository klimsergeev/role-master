// Path helpers: where the rule-checks folder is, project-relative paths, glob matching.
import { dirname, join, relative, resolve, isAbsolute, sep, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";

// runtime/lib/paths.mjs -> runtime/ -> .claude/rule-checks/
export const RUNTIME_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
export const CHECKS_DIR = dirname(RUNTIME_DIR);

// Places the skill itself writes to. No check except protect-paths looks at them.
export const SKILL_OWN_PATHS = [
  ".claude/rule-checks/**",
  ".claude/settings.json",
  ".claude/rules/rule-checks.md",
  ".claude/rules/project-rules.md",
];

export const PROBE_REL = ".claude/rule-checks/live-probe.blocked";

export function projectRoot(input) {
  const fromEnv = process.env.CLAUDE_PROJECT_DIR;
  const root = fromEnv && fromEnv.trim() ? fromEnv : (input && input.cwd) || process.cwd();
  return resolve(root);
}

export function stateDir() {
  const fromEnv = process.env.RULE_CHECKS_STATE_DIR;
  return fromEnv && fromEnv.trim() ? resolve(fromEnv) : join(CHECKS_DIR, "state");
}

export function expandHome(p) {
  if (typeof p !== "string") return p;
  if (p === "~") return homedir();
  if (p.startsWith("~/")) return join(homedir(), p.slice(2));
  return p;
}

function isOutside(rel) {
  return rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel);
}

function safeRealpath(p) {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

// Realpath of the nearest existing ancestor plus the rest of the path.
function realpathOfNearest(abs) {
  let current = abs;
  const rest = [];
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) return abs;
    rest.unshift(basename(current));
    current = parent;
  }
  return join(safeRealpath(current), ...rest);
}

function toPosix(p) {
  return p.split(sep).join("/");
}

// Returns { abs, rel } where rel is the path from the project root with "/" separators,
// or null when the path lies outside the root.
export function locate(root, filePath) {
  if (typeof filePath !== "string" || filePath === "") return null;
  const abs = isAbsolute(filePath) ? resolve(filePath) : resolve(root, filePath);
  let rel = relative(root, abs);
  if (isOutside(rel)) {
    const realRel = relative(safeRealpath(root), realpathOfNearest(abs));
    if (!isOutside(realRel)) rel = realRel;
  }
  if (isOutside(rel)) return { abs, rel: null };
  return { abs, rel: rel === "" ? "." : toPosix(rel) };
}

export function samePath(a, b) {
  if (!a || !b) return false;
  if (resolve(a) === resolve(b)) return true;
  return realpathOfNearest(resolve(a)) === realpathOfNearest(resolve(b));
}

let picomatchModule = null;

export async function loadPicomatch() {
  if (!picomatchModule) {
    const mod = await import("picomatch");
    picomatchModule = mod.default || mod;
  }
  return picomatchModule;
}

const matcherCache = new Map();

// Glob match with dot files included. Patterns are project-relative or absolute.
export async function globMatch(patterns, value) {
  if (!patterns || patterns.length === 0) return false;
  const pm = await loadPicomatch();
  const key = JSON.stringify(patterns);
  let matcher = matcherCache.get(key);
  if (!matcher) {
    matcher = pm(patterns, { dot: true });
    matcherCache.set(key, matcher);
  }
  return matcher(value);
}

export async function isSkillOwnPath(rel) {
  if (!rel) return false;
  return globMatch(SKILL_OWN_PATHS, rel);
}

export function checksPath(...parts) {
  return join(CHECKS_DIR, ...parts);
}
