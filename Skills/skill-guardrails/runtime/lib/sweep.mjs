// Safety net on Stop: in a git project, files changed past Write and Edit (for example
// by a Bash command) are checked against their version in HEAD.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { locate } from "./paths.mjs";

export const SWEEP_LIMIT = 50;

function git(args, cwd) {
  return spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

// The top folder of the repository that holds the project root, or null.
export function gitTop(root) {
  const inside = git(["-C", root, "rev-parse", "--is-inside-work-tree"], root);
  if (inside.status !== 0 || inside.stdout.trim() !== "true") return null;
  const top = git(["-C", root, "rev-parse", "--show-toplevel"], root);
  return top.status === 0 ? top.stdout.trim() : null;
}

// Changed and untracked files under the root, deleted ones excluded.
// Returns [{ rel, abs, fromTop }].
export function changedFiles(root, top) {
  const status = git(["-C", root, "status", "--porcelain=v1", "-z", "--untracked-files=all", "--", "."], root);
  if (status.status !== 0) return [];
  const parts = status.stdout.split("\0");
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    const code = entry.slice(0, 2);
    const fromTop = entry.slice(3);
    if (code[0] === "R" || code[0] === "C") i++; // the old name follows
    if (code.includes("D")) continue;
    const abs = join(top, fromTop);
    if (!existsSync(abs)) continue;
    const loc = locate(root, abs);
    if (!loc || !loc.rel) continue;
    out.push({ rel: loc.rel, abs, fromTop });
  }
  return out;
}

// Content of a file in HEAD, or null when HEAD does not have it.
export function headContent(top, fromTop) {
  const show = git(["-C", top, "show", `HEAD:${fromTop}`], top);
  return show.status === 0 ? show.stdout : null;
}
