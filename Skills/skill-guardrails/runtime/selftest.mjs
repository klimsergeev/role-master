#!/usr/bin/env node
// Self-test of the rule checks: runs the samples in fixtures/<check>/ through the
// launcher. violation-*.json must make the check fire (deny on PreToolUse, decision
// "block" on Stop and SubagentStop); clean-*.json must not. A failure of a linter
// during a sample is a FAIL too.
//   node selftest.mjs [--only <name>]
// Sample fields: event, input (hook input without the common fields), files (project
// files "before", path from the root), git (files in HEAD), state ({ prompt, calls }).
// Placeholders in input: {projectRoot} - the temporary root of the sample, {home}.
// Exit code 0 when every sample passed, 1 otherwise.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { CHECKS_DIR } from "./lib/paths.mjs";
import { loadRegistry, validateRegistry } from "./lib/registry.mjs";
import { fillDeep } from "./lib/templates.mjs";

const LAUNCHER = join(dirname(fileURLToPath(import.meta.url)), "rule-checks.mjs");
const SESSION = "selftest";
const PROMPT = "selftest-prompt";

function parseArgs() {
  const i = process.argv.indexOf("--only");
  return { only: i !== -1 ? process.argv[i + 1] : null };
}

function writeFiles(root, files) {
  for (const [rel, content] of Object.entries(files || {})) {
    const abs = join(root, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
}

function git(root, args) {
  const r = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(root) } });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
}

function prepareRoot(root, sample) {
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  if (sample.git) {
    git(root, ["init", "-q"]);
    writeFiles(root, sample.git);
    git(root, ["add", "-A"]);
    git(root, ["-c", "user.name=selftest", "-c", "user.email=selftest@example.invalid", "commit", "-q", "-m", "sample"]);
  }
  writeFiles(root, sample.files);
}

function prepareState(stateDir, sample, replacements) {
  rmSync(stateDir, { recursive: true, force: true });
  if (!sample.state) return;
  const sessionDir = join(stateDir, SESSION);
  if (typeof sample.state.prompt === "string") {
    mkdirSync(join(sessionDir, "prompts"), { recursive: true });
    writeFileSync(join(sessionDir, "prompts", `${PROMPT}.json`), JSON.stringify({ prompt: fillDeep(sample.state.prompt, replacements) }));
  }
  (sample.state.calls || []).forEach((call, i) => {
    const dir = join(sessionDir, "calls", PROMPT);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `call-${i}.json`), JSON.stringify(fillDeep(call, replacements)));
  });
}

function hookInput(sample, root, replacements) {
  const event = sample.event;
  const common = { session_id: SESSION, transcript_path: "", cwd: root, prompt_id: PROMPT, hook_event_name: event };
  if (event === "PreToolUse") common.tool_use_id = "selftest-tool";
  if (event === "Stop" || event === "SubagentStop") Object.assign(common, { stop_hook_active: false, background_tasks: [] });
  return { ...common, ...fillDeep(sample.input || {}, replacements) };
}

function runSample(name, file, sample) {
  const base = join(CHECKS_DIR, "state", "selftest", `${name}-${file.replace(/\.json$/, "")}`);
  const root = join(base, "root");
  const stateDir = join(base, "state");
  const replacements = { "{projectRoot}": root, "{home}": homedir() };
  try {
    prepareRoot(root, sample);
    prepareState(stateDir, sample, replacements);
    const result = spawnSync(process.execPath, [LAUNCHER, "hook"], {
      input: JSON.stringify(hookInput(sample, root, replacements)),
      encoding: "utf8",
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: root,
        RULE_CHECKS_ONLY: name,
        RULE_CHECKS_FORCE_SEVERITY: "block",
        RULE_CHECKS_STATE_DIR: stateDir,
        GIT_CEILING_DIRECTORIES: base,
      },
    });
    let out = {};
    try {
      out = result.stdout.trim() ? JSON.parse(result.stdout) : {};
    } catch {
      return { pass: false, note: `launcher output is not JSON: ${result.stdout.slice(0, 300)}` };
    }
    const decision = out.hookSpecificOutput && out.hookSpecificOutput.permissionDecision;
    const fired = decision === "deny" || out.decision === "block";
    const failure = typeof out.systemMessage === "string" && /сбой проверки|запускатель упал|не выполнялись/.test(out.systemMessage);
    const expected = file.startsWith("violation");
    if (failure) return { pass: false, note: out.systemMessage };
    if (fired !== expected) {
      return { pass: false, note: expected ? "the check did not fire" : `the check fired: ${(out.hookSpecificOutput && out.hookSpecificOutput.permissionDecisionReason) || out.reason || ""}` };
    }
    return { pass: true };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

function main() {
  const { only } = parseArgs();
  const { registry, error } = loadRegistry();
  if (!registry) {
    console.log(`FAIL registry: ${error}`);
    process.exitCode = 1;
    return;
  }
  const { errors, warnings } = validateRegistry(registry);
  for (const w of warnings) console.log(`WARN ${w}`);
  if (errors.length) {
    for (const e of errors) console.log(`FAIL registry: ${e}`);
    process.exitCode = 1;
    return;
  }
  const checks = registry.checks.filter((c) => ["active", "draft", "builtin"].includes(c.status) && (!only || c.name === only));
  if (only && checks.length === 0) {
    console.log(`FAIL no active, draft or builtin check named ${only}`);
    process.exitCode = 1;
    return;
  }
  let failed = 0;
  let total = 0;
  for (const check of checks) {
    const dir = join(CHECKS_DIR, "fixtures", check.name);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^(violation|clean)-.*\.json$/.test(f)) : [];
    files.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (!files.some((f) => f.startsWith("violation")) || !files.some((f) => f.startsWith("clean"))) {
      console.log(`FAIL ${check.name}: needs at least one violation-*.json and one clean-*.json in fixtures/${check.name}/`);
      failed++;
      continue;
    }
    for (const file of files) {
      total++;
      let sample;
      try {
        sample = JSON.parse(readFileSync(join(dir, file), "utf8"));
      } catch (e) {
        console.log(`FAIL ${check.name}/${file}  sample does not parse: ${e.message}`);
        failed++;
        continue;
      }
      const { pass, note } = runSample(check.name, file, sample);
      console.log(`${pass ? "PASS" : "FAIL"} ${check.name}/${file}${note ? `  ${note.replace(/\n/g, " | ").slice(0, 400)}` : ""}`);
      if (!pass) failed++;
    }
  }
  rmSync(join(CHECKS_DIR, "state", "selftest"), { recursive: true, force: true });
  console.log(failed ? `FAILED ${failed} of ${total}` : `all passed (${total})`);
  process.exitCode = failed ? 1 : 0;
}

main();
