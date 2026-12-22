// project-command: a command of the project (tests, build, a linter it already has)
// must exit with code 0 at the end of a turn. With onlyIfChanged the command runs only
// if this turn wrote a matching file with Write or Edit.
import { spawnSync } from "node:child_process";
import { locate, globMatch } from "../paths.mjs";
import { readCalls } from "../state.mjs";
import { violation } from "../ratchet.mjs";

async function changedThisTurn(check, ctx) {
  const globs = check.params.onlyIfChanged;
  if (!Array.isArray(globs) || globs.length === 0) return true;
  for (const call of readCalls(ctx.sessionId, ctx.promptId)) {
    if (call.tool_name !== "Write" && call.tool_name !== "Edit") continue;
    const loc = locate(ctx.root, call.tool_input && call.tool_input.file_path);
    if (loc && loc.rel && (await globMatch(globs, loc.rel))) return true;
  }
  return false;
}

export async function evaluate(check, ctx) {
  const command = check.params.command;
  if (!Array.isArray(command) || command.length === 0) {
    throw new Error("params.command must be a non-empty array of arguments");
  }
  if (!(await changedThisTurn(check, ctx))) return [];
  const timeoutSec = Number(check.params.timeoutSec) > 0 ? Number(check.params.timeoutSec) : 300;
  const result = spawnSync(command[0], command.slice(1), {
    cwd: ctx.root,
    encoding: "utf8",
    timeout: timeoutSec * 1000,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) {
    if (result.error.code === "ETIMEDOUT") throw new Error(`${command.join(" ")} did not finish in ${timeoutSec} s`);
    throw new Error(`${command.join(" ")} did not start: ${result.error.message}`);
  }
  if (result.status === 0) return [];
  const output = `${result.stdout || ""}${result.stderr || ""}`;
  const tail = output.length > 3000 ? output.slice(-3000) : output;
  return [
    violation(check.name, {
      rule: "exit-code",
      text: `exit ${result.status}`,
      detail: `${command.join(" ")} exited with code ${result.status}. Last output:\n${tail.trim()}`,
    }),
  ];
}
