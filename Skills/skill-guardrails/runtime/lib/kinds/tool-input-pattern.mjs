// tool-input-pattern: a field of tool_input (a command, a subagent prompt, questions to
// the user) must or must not match patterns; listed paths must exist.
import { existsSync } from "node:fs";
import { fieldText } from "../input.mjs";
import { buildRegex, fill } from "../templates.mjs";
import { violation } from "../ratchet.mjs";
import { matchesOutsideQuotes } from "../quotes.mjs";

export async function evaluate(check, ctx, call) {
  const p = check.params;
  const t = ctx.templateCtx;
  const text = fieldText(call.toolInput, p.field || "command");
  const label = p.field || "command";
  if (p.when) {
    const when = buildRegex(typeof p.when === "string" ? { regex: p.when } : p.when, t);
    if (!when.test(text)) return [];
  }
  const out = [];
  for (const entry of p.mustMatch || []) {
    const re = buildRegex(entry, t);
    if (!re.test(text)) {
      out.push(violation(check.name, { rule: "mustMatch", text: re.display, detail: `${label} does not contain ${re.display}` }));
    }
  }
  for (const entry of p.mustNotMatch || []) {
    // In a shell command « and » are plain characters, not quotes: nothing is skipped there.
    const re = buildRegex(entry, t, "g");
    const [m] = label === "command" ? text.matchAll(re) : matchesOutsideQuotes(text, re);
    if (m) {
      out.push(violation(check.name, { rule: "mustNotMatch", text: m[0], detail: `${label} contains "${m[0].slice(0, 200)}" (pattern ${re.display})` }));
    }
  }
  for (const raw of p.pathMustExist || []) {
    const path = fill(raw, t);
    if (!existsSync(path)) {
      out.push(violation(check.name, { rule: "pathMustExist", text: path, detail: `path does not exist: ${path}` }));
    }
  }
  return out;
}
