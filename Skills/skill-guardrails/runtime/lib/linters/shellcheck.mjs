// ShellCheck: one run per text, no .shellcheckrc or .editorconfig (--norc), all
// severities (-S style), optional checks of all records (-o); records pick their
// findings afterwards. Exit codes 0 and 1 are success.
import { spawnSync } from "node:child_process";

export function runShellcheck(bin, text, { optional = [], dialect = null } = {}) {
  const args = ["--norc", "-f", "json1", "-S", "style"];
  if (optional.length) args.push("-o", optional.join(","));
  if (dialect) args.push("-s", dialect);
  args.push("-");
  const result = spawnSync(bin, args, { input: text, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`ShellCheck exited with code ${result.status}: ${(result.stderr || result.stdout || "").trim().slice(0, 500)}`);
  }
  const out = (result.stdout || "").trim();
  if (!out) return [];
  const parsed = JSON.parse(out);
  return Array.isArray(parsed) ? parsed : parsed.comments || [];
}
