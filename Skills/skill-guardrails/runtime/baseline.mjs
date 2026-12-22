#!/usr/bin/env node
// Old violations: every file of the project is checked by every active record as if it
// were written now. Content checks see the whole current text; path checks with targets
// relative-path and file-name see the existing name. Checks that depend on the moment
// of the action (path-scope, new-directories) are skipped. For {agent} placeholders the
// agent is the first folder of the file's path; files in the root belong to the main
// session. Nothing is fixed.
//   node baseline.mjs --project <root>
// Writes the full list to .claude/rule-checks/state/baseline-<YYYY-MM-DD>.json and a
// summary to stdout.
import { spawnSync } from "node:child_process";
import { readdirSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, relative, sep } from "node:path";
import { CHECKS_DIR, isSkillOwnPath, globMatch } from "./lib/paths.mjs";
import { loadRegistry, KIND_META, agentApplies } from "./lib/registry.mjs";
import { makeContext } from "./lib/templates.mjs";
import { readText, isBinaryFile, pathApplies, runContentChecks } from "./lib/content.mjs";
import { targetsOf, matchTargets } from "./lib/kinds/path-pattern.mjs";

const EXAMPLES = 10;

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i !== -1 ? process.argv[i + 1] : null;
}

function listFiles(root) {
  const lsFiles = spawnSync("git", ["-C", root, "ls-files", "-co", "--exclude-standard", "-z"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (lsFiles.status === 0) return lsFiles.stdout.split("\0").filter(Boolean);
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === ".git" || name === "node_modules") continue;
      const abs = join(dir, name);
      const info = statSync(abs);
      if (info.isDirectory()) walk(abs);
      else if (info.isFile()) out.push(relative(root, abs).split(sep).join("/"));
    }
  };
  walk(root);
  return out;
}

function skipped(rel) {
  return rel.startsWith(".git/") || rel.includes("/node_modules/") || rel.startsWith("node_modules/") || rel.startsWith(".claude/rule-checks/");
}

async function main() {
  const project = argValue("--project");
  if (!project) {
    console.error("usage: node baseline.mjs --project <root>");
    process.exitCode = 2;
    return;
  }
  const root = resolve(project);
  const { registry, error } = loadRegistry();
  if (!registry) {
    console.error(error);
    process.exitCode = 1;
    return;
  }
  const active = registry.checks.filter((c) => c.status === "active" && KIND_META[c.kind]);
  const pathChecks = active.filter((c) => c.kind === "path-pattern" && (c.params.target || "relative-path") !== "new-directories");
  const contentChecks = active.filter((c) => KIND_META[c.kind].content);
  const found = [];
  const failures = [];

  for (const rel of listFiles(root)) {
    if (skipped(rel) || (await isSkillOwnPath(rel))) continue;
    const abs = join(root, rel);
    const slash = rel.indexOf("/");
    const agentType = slash > 0 ? rel.slice(0, slash) : null;
    const templateCtx = makeContext({ projectRoot: root, agentType, mainSessionName: registry.mainSessionName });

    for (const check of pathChecks) {
      if (!agentApplies(check, agentType)) continue;
      const a = check.appliesTo;
      if (a.exceptPaths.length && (await globMatch(a.exceptPaths, rel))) continue;
      if (!(await globMatch(a.paths, rel))) continue;
      for (const v of matchTargets(check, templateCtx, targetsOf(check, root, rel, { exists: true, ignoreOnlyNew: true }))) {
        found.push({ check: check.name, pathCheck: true, file: rel, line: null, detail: v.detail });
      }
    }

    if (!contentChecks.length || isBinaryFile(abs)) continue;
    const text = readText(abs);
    if (text === null) continue;
    const applicable = [];
    for (const check of contentChecks) {
      if (agentApplies(check, agentType) && (await pathApplies(check, rel, text))) applicable.push(check);
    }
    if (!applicable.length) continue;
    const ctx = { root, checksDir: CHECKS_DIR, registry, input: {}, event: "baseline", templateCtx };
    const { results, failures: f } = await runContentChecks(applicable, ctx, { rel, abs, before: "", after: text, beforeExists: false });
    for (const failure of f) failures.push({ check: failure.check.name, file: rel, message: failure.message });
    for (const { check, after } of results.values()) {
      for (const v of after) found.push({ check: check.name, pathCheck: false, file: rel, line: v.line, detail: v.detail });
    }
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const outDir = join(CHECKS_DIR, "state");
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, `baseline-${date}.json`);
  writeFileSync(outFile, `${JSON.stringify({ date, root, violations: found, failures }, null, 2)}\n`);

  const byCheck = new Map();
  for (const v of found) {
    if (!byCheck.has(v.check)) byCheck.set(v.check, []);
    byCheck.get(v.check).push(v);
  }
  if (byCheck.size === 0) console.log("Old violations: none.");
  for (const [name, list] of byCheck) {
    const note = list[0].pathCheck ? " (path check on existing files: it cannot tell user materials from agent artifacts)" : "";
    console.log(`${name}: ${list.length}${note}`);
    for (const v of list.slice(0, EXAMPLES)) console.log(`  - ${v.file}${v.line ? `:${v.line}` : ""} ${v.detail}`);
    if (list.length > EXAMPLES) console.log(`  - and ${list.length - EXAMPLES} more`);
  }
  for (const f of failures.slice(0, EXAMPLES)) console.log(`failure: ${f.check} on ${f.file}: ${f.message}`);
  console.log(`Full list: ${relative(root, outFile).split(sep).join("/")}`);
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : String(e));
  process.exitCode = 1;
});
