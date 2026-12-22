// path-pattern: the path of a file being written must or must not match patterns.
// target: relative-path | file-name | new-directories (each folder of the path that
// does not exist yet, as a path from the root).
import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import { buildRegex } from "../templates.mjs";
import { violation } from "../ratchet.mjs";

export function targetsOf(check, root, rel, { exists, ignoreOnlyNew = false } = {}) {
  const p = check.params;
  if (p.onlyNewFiles && exists && !ignoreOnlyNew) return [];
  const target = p.target || "relative-path";
  if (target === "relative-path") return [rel];
  if (target === "file-name") return [posix.basename(rel)];
  if (target === "new-directories") {
    const parts = rel.split("/").slice(0, -1);
    const out = [];
    for (let i = 1; i <= parts.length; i++) {
      const dir = parts.slice(0, i).join("/");
      if (!existsSync(join(root, dir))) out.push(dir);
    }
    return out;
  }
  return [];
}

export function matchTargets(check, templateCtx, targets) {
  const out = [];
  for (const value of targets) {
    for (const entry of check.params.mustMatch || []) {
      const re = buildRegex(entry, templateCtx);
      if (!re.test(value)) {
        out.push(violation(check.name, { rule: "mustMatch", text: value, detail: `${value}: does not match ${re.display}` }));
      }
    }
    for (const entry of check.params.mustNotMatch || []) {
      const re = buildRegex(entry, templateCtx);
      if (re.test(value)) {
        out.push(violation(check.name, { rule: "mustNotMatch", text: value, detail: `${value}: matches ${re.display}` }));
      }
    }
  }
  return out;
}

export async function evaluate(check, ctx, call) {
  if (!call.file || !call.file.rel) return [];
  return matchTargets(check, ctx.templateCtx, targetsOf(check, ctx.root, call.file.rel, { exists: call.file.exists }));
}
