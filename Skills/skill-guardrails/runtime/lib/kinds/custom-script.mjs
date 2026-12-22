// custom-script: a script of the project checks what no ready kind covers.
// stdin:  { "input": <hook input>, "check": <record>, "projectRoot": "...", "content": "<text or null>" }
// stdout: { "violations": [ { "key": "...", "detail": "..." } ] }, exit code 0.
// Any other exit code or unreadable output is a failure of the check, not a violation.
// With ratchet: true the script runs twice on Write and Edit, on "before" and "after".
import { spawnSync } from "node:child_process";
import { resolve, extname } from "node:path";
import { violation } from "../ratchet.mjs";

function run(check, ctx, content) {
  const script = resolve(ctx.checksDir, check.params.script || "");
  const ext = extname(script);
  const [cmd, args] = [".mjs", ".js", ".cjs"].includes(ext) ? [process.execPath, [script]] : [script, []];
  const payload = JSON.stringify({ input: ctx.input, check, projectRoot: ctx.root, content });
  const result = spawnSync(cmd, args, { cwd: ctx.root, input: payload, encoding: "utf8", timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw new Error(`script did not run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`script exited with code ${result.status}: ${(result.stderr || "").trim().slice(0, 300)}`);
  let parsed;
  try {
    parsed = JSON.parse(result.stdout || "{}");
  } catch {
    throw new Error("script output is not JSON");
  }
  return (parsed.violations || []).map((v) =>
    violation(check.name, { rule: "custom", text: v.key, line: v.line ?? null, detail: v.detail || v.key }),
  );
}

// Events other than content comparison: one run with content of the call, if any.
export async function evaluate(check, ctx, call) {
  const content = call && call.file ? call.file.after : null;
  return run(check, ctx, content);
}

// Content comparison on Write and Edit when ratchet is true.
export async function lintContent(checks, ctx, file) {
  const results = new Map();
  const failures = [];
  for (const check of checks) {
    try {
      results.set(check.name, {
        check,
        before: file.beforeExists ? run(check, ctx, file.before) : [],
        after: run(check, ctx, file.after),
      });
    } catch (error) {
      failures.push({ check, message: error.message });
    }
  }
  return { results, failures };
}
