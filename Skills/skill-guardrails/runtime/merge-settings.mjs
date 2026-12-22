#!/usr/bin/env node
// Merges the rule-checks hook entries into .claude/settings.json of the project, or
// removes them with --remove. Entries of the skill are recognized by args[0] ending in
// /.claude/rule-checks/runtime/rule-checks.mjs; all other keys and hooks are kept in
// their order. The file is written only when it changes.
//   node merge-settings.mjs --project <root> [--remove]
// Prints one of: "added: <events>", "replaced: <events>", "removed: <events>", "no changes".
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";

const MARK = "/.claude/rule-checks/runtime/rule-checks.mjs";
const ARG0 = "${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs";
const MATCHER = "^(Write|Edit|Read|Glob|Grep|Bash|PowerShell|Agent|AskUserQuestion|SubagentHandback)$";
// PostToolUse records that a protected change ran, so the rest of the turn goes without
// asking. One `if` rule per handler: the hook starts only for changes of the checks.
const POST_IFS = [
  "Write(**/.claude/rule-checks/**)",
  "Edit(**/.claude/rule-checks/**)",
  "Write(**/.claude/settings*.json)",
  "Edit(**/.claude/settings*.json)",
  "Bash(*rule-checks*)",
];
const EVENTS = [
  { name: "SessionStart", timeout: 30 },
  { name: "UserPromptSubmit", timeout: 30 },
  { name: "PreToolUse", timeout: 30, matcher: MATCHER },
  { name: "PostToolUse", timeout: 30, matcher: "^(Write|Edit|Bash)$", ifs: POST_IFS },
  { name: "Stop", timeout: 600 },
  { name: "SubagentStop", timeout: 600 },
];

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i !== -1 ? process.argv[i + 1] : null;
}

function isOurs(handler) {
  return Boolean(handler && Array.isArray(handler.args) && typeof handler.args[0] === "string" && handler.args[0].endsWith(MARK));
}

function groupFor(event) {
  const group = {};
  if (event.matcher) group.matcher = event.matcher;
  const handler = (extra) => ({ type: "command", ...extra, command: "node", args: [ARG0, "hook"], timeout: event.timeout });
  group.hooks = event.ifs ? event.ifs.map((rule) => handler({ if: rule })) : [handler({})];
  return group;
}

function main() {
  const project = argValue("--project");
  if (!project) {
    console.error("usage: node merge-settings.mjs --project <root> [--remove]");
    process.exitCode = 2;
    return;
  }
  const remove = process.argv.includes("--remove");
  const file = join(resolve(project), ".claude", "settings.json");
  let original = "{}";
  if (existsSync(file)) original = readFileSync(file, "utf8");
  let settings;
  try {
    settings = JSON.parse(original);
  } catch (error) {
    console.error(`settings.json does not parse, nothing written: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    console.error("settings.json is not a JSON object, nothing written");
    process.exitCode = 1;
    return;
  }
  const before = JSON.stringify(settings);
  const hooks = settings.hooks && typeof settings.hooks === "object" ? settings.hooks : {};
  const had = new Set();

  // 1. Take out the handlers of the skill and the groups that become empty.
  for (const [event, groups] of Object.entries(hooks)) {
    if (!Array.isArray(groups)) continue;
    const kept = [];
    for (const group of groups) {
      const handlers = Array.isArray(group.hooks) ? group.hooks : [];
      const others = handlers.filter((h) => !isOurs(h));
      if (others.length !== handlers.length) had.add(event);
      if (others.length === handlers.length) kept.push(group);
      else if (others.length) kept.push({ ...group, hooks: others });
    }
    hooks[event] = kept;
  }
  // 2. Add the groups of the skill at the end of their events.
  if (!remove) {
    for (const event of EVENTS) {
      if (!Array.isArray(hooks[event.name])) hooks[event.name] = [];
      hooks[event.name].push(groupFor(event));
    }
  }
  // 3. Only now drop events left empty, so that the order of keys stays stable.
  for (const [event, groups] of Object.entries(hooks)) {
    if (Array.isArray(groups) && groups.length === 0) delete hooks[event];
  }
  if (Object.keys(hooks).length) settings.hooks = hooks;
  else delete settings.hooks;

  if (JSON.stringify(settings) === before) {
    console.log("no changes");
    return;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(settings, null, 2)}\n`);
  if (remove) {
    console.log(`removed: ${[...had].join(", ")}`);
    return;
  }
  const added = EVENTS.map((e) => e.name).filter((e) => !had.has(e));
  const replaced = EVENTS.map((e) => e.name).filter((e) => had.has(e));
  if (added.length) console.log(`added: ${added.join(", ")}`);
  if (replaced.length) console.log(`replaced: ${replaced.join(", ")}`);
}

main();
