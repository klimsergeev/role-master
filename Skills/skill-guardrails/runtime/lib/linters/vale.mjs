// Vale from the npm package @vale-cli/vale: text on stdin, the future path in --path,
// only the configuration of the rule checks (--no-global --config).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { valeAlertInQuote } from "../quotes.mjs";

export function valeBinary(checksDir) {
  if (process.env.VALE_BINARY) return process.env.VALE_BINARY;
  const pkgDir = join(checksDir, "node_modules", "@vale-cli", `vale-${process.platform}-${process.arch}`);
  for (const name of ["vale", join("bin", "vale")]) {
    if (existsSync(join(pkgDir, name))) return join(pkgDir, name);
  }
  const shim = join(checksDir, "node_modules", ".bin", "vale");
  return existsSync(shim) ? shim : null;
}

// Returns the list of alerts outside «…» quotes. Exit codes 0 and 1 are success, anything
// else a failure.
export function runVale(checksDir, root, rel, text) {
  const bin = valeBinary(checksDir);
  if (!bin) throw new Error("Vale is not installed in .claude/rule-checks/node_modules");
  const result = spawnSync(
    bin,
    ["--no-global", "--config", join(checksDir, "config", "vale", ".vale.ini"), "--output", "JSON", "--path", rel],
    { cwd: root, input: text, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`Vale exited with code ${result.status}: ${(result.stderr || result.stdout || "").trim().slice(0, 500)}`);
  }
  const out = (result.stdout || "").trim();
  if (!out) return [];
  const parsed = JSON.parse(out);
  return Object.values(parsed).flat().filter((alert) => !valeAlertInQuote(text, alert));
}
