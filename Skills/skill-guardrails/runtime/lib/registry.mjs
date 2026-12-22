// The registry .claude/rule-checks/checks.json: loading, defaults, validation, selection.
import { readFileSync } from "node:fs";
import { CHECKS_DIR } from "./paths.mjs";
import { join, isAbsolute } from "node:path";

// Path of an installed program (ruff, shellcheck): registry "tools.<name>.path",
// relative to .claude/rule-checks/ or absolute; by default bin/<name>.
export function toolPath(registry, name) {
  const configured = registry && registry.tools && registry.tools[name] && registry.tools[name].path;
  const path = configured || join("bin", name);
  return isAbsolute(path) ? path : join(CHECKS_DIR, path);
}

const JS_FILES = ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"];

// What each kind needs: events it runs on, whether it looks at a file path,
// whether it compares content "before" and "after", allowed severities.
export const KIND_META = {
  "path-pattern": { events: ["PreToolUse"], tools: ["Write", "Edit"], pathBased: true, severities: ["block", "ask", "report", "off"] },
  "path-scope": { events: ["PreToolUse"], tools: ["Write", "Edit", "Read", "Glob", "Grep"], pathBased: true, severities: ["block", "ask", "report", "off"] },
  "content-pattern": { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, severities: ["block", "ask", "report", "off"] },
  markdownlint: { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, linter: true, defaultPaths: ["**/*.md"], severities: ["block", "ask", "report", "off"] },
  vale: { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, linter: true, defaultPaths: ["**/*.md"], severities: ["block", "ask", "report", "off"] },
  eslint: { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, linter: true, defaultPaths: JS_FILES, severities: ["block", "ask", "report", "off"] },
  ruff: { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, linter: true, defaultPaths: ["**/*.py"], severities: ["block", "ask", "report", "off"] },
  shellcheck: { events: ["PreToolUse", "Stop"], tools: ["Write", "Edit"], pathBased: true, content: true, linter: true, defaultPaths: ["**/*.sh", "**/*.bash"], shebang: true, severities: ["block", "ask", "report", "off"] },
  "tool-input-pattern": { events: ["PreToolUse"], tools: null, severities: ["block", "ask", "report", "off"] },
  "answer-pattern": { events: ["Stop", "SubagentStop", "PreToolUse"], tools: ["SubagentHandback"], severities: ["block", "ask", "report", "off"] },
  "project-command": { events: ["Stop", "SubagentStop"], tools: null, severities: ["block", "report", "off"], askDegrades: true },
  "turn-requires-tool-call": { events: ["Stop"], tools: null, severities: ["block", "report", "off"], askDegrades: true },
  "custom-script": { events: null, tools: null, severities: ["block", "ask", "report", "off"] },
  "protect-paths": { events: ["PreToolUse"], tools: ["Write", "Edit", "Bash", "PowerShell"], pathBased: false, severities: ["ask", "report", "off"] },
};

export const SEVERITIES = ["block", "ask", "report", "off"];
export const RUNNABLE_STATUS = ["active", "builtin"];

export function registryPath() {
  return join(CHECKS_DIR, "checks.json");
}

export function loadRegistry() {
  let text;
  try {
    text = readFileSync(registryPath(), "utf8");
  } catch (error) {
    return { registry: null, error: `checks.json is not readable: ${error.message}` };
  }
  try {
    const registry = JSON.parse(text);
    if (!registry || !Array.isArray(registry.checks)) {
      return { registry: null, error: "checks.json has no \"checks\" array" };
    }
    registry.checks = registry.checks.map(normalizeCheck);
    return { registry, error: null };
  } catch (error) {
    return { registry: null, error: `checks.json does not parse: ${error.message}` };
  }
}

export function normalizeCheck(check) {
  const meta = KIND_META[check.kind] || {};
  const given = check.appliesTo || {};
  const appliesTo = {
    agents: Array.isArray(given.agents) ? given.agents : ["*"],
    exceptAgents: Array.isArray(given.exceptAgents) ? given.exceptAgents : [],
    mainSession: given.mainSession !== false,
    paths: Array.isArray(given.paths) ? given.paths : meta.defaultPaths || ["**"],
    exceptPaths: Array.isArray(given.exceptPaths) ? given.exceptPaths : [],
  };
  return { ...check, params: check.params || {}, appliesTo };
}

// Problems that make a registry unusable or a check meaningless.
export function validateRegistry(registry) {
  const errors = [];
  const warnings = [];
  const seen = new Set();
  for (const check of registry.checks) {
    if (!check.name) errors.push("a check has no name");
    else if (seen.has(check.name)) errors.push(`duplicate check name: ${check.name}`);
    seen.add(check.name);
    const runnable = ["active", "draft", "builtin"].includes(check.status);
    if (!runnable) continue;
    const meta = KIND_META[check.kind];
    if (!meta) {
      errors.push(`${check.name}: unknown kind ${check.kind}`);
      continue;
    }
    if (!SEVERITIES.includes(check.severity)) {
      errors.push(`${check.name}: unknown severity ${check.severity}`);
    } else if (!meta.severities.includes(check.severity)) {
      if (check.severity === "ask" && meta.askDegrades) {
        warnings.push(`${check.name}: severity ask works as report plus a message to the user on Stop and SubagentStop`);
      } else {
        errors.push(`${check.name}: severity ${check.severity} is not allowed for kind ${check.kind}`);
      }
    }
  }
  return { errors, warnings };
}

function agentMatches(list, agentType) {
  const lower = agentType.toLowerCase();
  return list.some((entry) => entry === "*" || String(entry).toLowerCase() === lower);
}

// Does the check apply to the agent that acts? No agent_type means the main session.
export function agentApplies(check, agentType) {
  const a = check.appliesTo;
  if (!agentType) return a.mainSession;
  if (!agentMatches(a.agents, agentType)) return false;
  if (a.exceptAgents.length && agentMatches(a.exceptAgents, agentType)) return false;
  return true;
}

export function effectiveSeverity(check) {
  const forced = process.env.RULE_CHECKS_FORCE_SEVERITY;
  if (forced && SEVERITIES.includes(forced)) return forced;
  return check.severity;
}

// Checks that may run now: status, severity, kind, the acting agent.
export function runnableChecks(registry, agentType) {
  const only = process.env.RULE_CHECKS_ONLY;
  return registry.checks.filter((check) => {
    if (only) {
      if (check.name !== only) return false;
      if (!["active", "draft", "builtin"].includes(check.status)) return false;
    } else if (!RUNNABLE_STATUS.includes(check.status)) {
      return false;
    }
    if (!KIND_META[check.kind]) return false;
    if (effectiveSeverity(check) === "off") return false;
    return agentApplies(check, agentType);
  });
}

// All records of one kind that may own a linter finding, applicable to this file or not.
// A finding owned by a record that does not apply here is dropped, not given to a preset.
export function siblings(registry, kind) {
  return registry.checks.filter((c) => c.kind === kind && ["active", "draft", "builtin"].includes(c.status));
}

export function checkEvents(check) {
  if (check.kind === "custom-script") return check.params.events || ["PreToolUse"];
  if (check.kind === "project-command") return check.params.events || ["Stop"];
  return KIND_META[check.kind].events;
}

export function checkTools(check) {
  if (check.kind === "tool-input-pattern" || check.kind === "custom-script") return check.params.tools || null;
  if (check.kind === "path-scope") {
    return check.params.access === "read" ? ["Read", "Glob", "Grep"] : ["Write", "Edit"];
  }
  return KIND_META[check.kind].tools;
}
