// Ruff: text on stdin with the future file name, only the configuration of the rule
// checks (--config), "# noqa" comments ignored, no cache folder in the project.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

export function runRuff(bin, checksDir, root, rel, text) {
  const result = spawnSync(
    bin,
    ["check", "--config", join(checksDir, "config", "ruff", "ruff.toml"), "--output-format", "json", "--ignore-noqa", "--no-cache", "--stdin-filename", rel, "-"],
    { cwd: root, input: text, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`Ruff exited with code ${result.status}: ${(result.stderr || result.stdout || "").trim().slice(0, 500)}`);
  }
  const out = (result.stdout || "").trim();
  return out ? JSON.parse(out) : [];
}
