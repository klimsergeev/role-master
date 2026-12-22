// Health of the rule checks: Node.js version, npm packages, programs, registry.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { CHECKS_DIR } from "./paths.mjs";
import { toolPath, validateRegistry } from "./registry.mjs";

function parseVersion(text) {
  const m = String(text || "").match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function versionAtLeast(current, minimum) {
  const a = parseVersion(current);
  const b = parseVersion(minimum);
  if (!a || !b) return true;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

function packageState(name) {
  const manifest = join(CHECKS_DIR, "node_modules", ...name.split("/"), "package.json");
  if (!existsSync(manifest)) return { name, ok: false };
  let version = null;
  try {
    version = JSON.parse(readFileSync(manifest, "utf8")).version;
  } catch {
    // keep version null
  }
  if (name === "@vale-cli/vale") {
    const platformPkg = join(CHECKS_DIR, "node_modules", "@vale-cli", `vale-${process.platform}-${process.arch}`);
    if (!existsSync(platformPkg)) return { name, version, ok: false, note: `platform package @vale-cli/vale-${process.platform}-${process.arch} is missing` };
  }
  return { name, version, ok: true };
}

export function health(registry, registryError) {
  const min = registry && registry.nodeMin ? registry.nodeMin : "0.0.0";
  const node = { version: process.versions.node, min, ok: versionAtLeast(process.versions.node, min) };

  let dependencies;
  try {
    dependencies = JSON.parse(readFileSync(join(CHECKS_DIR, "package.json"), "utf8")).dependencies || {};
  } catch {
    dependencies = {};
  }
  const packages = Object.keys(dependencies).map(packageState);

  const tools = [];
  for (const name of Object.keys((registry && registry.tools) || {})) {
    const path = toolPath(registry, name);
    const run = spawnSync(path, ["--version"], { encoding: "utf8", timeout: 10000 });
    if (run.error || run.status !== 0) {
      tools.push({ name, path, ok: false, error: run.error ? run.error.message : `exit ${run.status}` });
    } else {
      tools.push({ name, path, ok: true, version: (run.stdout || "").trim().split("\n").join(" ") });
    }
  }

  let registryState;
  if (registryError) {
    registryState = { ok: false, error: registryError };
  } else {
    const { errors } = validateRegistry(registry);
    registryState = { ok: errors.length === 0, checks: registry.checks.length, ...(errors.length ? { errors } : {}) };
  }

  const ok = node.ok && packages.every((p) => p.ok) && tools.every((t) => t.ok) && registryState.ok;
  return { node, packages, tools, registry: registryState, ok };
}

// Facts (English, for Claude) and fixes (Russian, for the user) for a broken state.
export function problems(state) {
  const facts = [];
  const fixes = [];
  if (!state.node.ok) {
    facts.push(`Node.js ${state.node.version} is older than the required ${state.node.min}.`);
    fixes.push(`поставить Node.js ${state.node.min} или новее и перезапустить Claude Code`);
  }
  const missing = state.packages.filter((p) => !p.ok);
  if (missing.length) {
    for (const p of missing) facts.push(`npm package ${p.name} is not installed in .claude/rule-checks/node_modules${p.note ? ` (${p.note})` : ""}.`);
    fixes.push("npm ci --prefix .claude/rule-checks --ignore-scripts --no-audit --no-fund");
  }
  const brokenTools = state.tools.filter((t) => !t.ok);
  if (brokenTools.length) {
    for (const t of brokenTools) facts.push(`program ${t.name} does not run (${t.path}: ${t.error}).`);
    fixes.push("node .claude/rule-checks/runtime/install-tools.mjs --project .");
  }
  if (!state.registry.ok) {
    facts.push(`checks.json is not usable: ${state.registry.error || state.registry.errors.join("; ")}.`);
    fixes.push("исправить .claude/rule-checks/checks.json (скилл skill-guardrails, задача «Проверка не срабатывает»)");
  }
  return { facts, fixes };
}
