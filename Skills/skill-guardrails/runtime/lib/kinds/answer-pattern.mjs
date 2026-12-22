// answer-pattern: the final answer of an agent must or must not match patterns.
// Text: last_assistant_message on Stop (main session) and SubagentStop (subagent), or
// tool_input.message of SubagentHandback on PreToolUse. A SubagentStop after a
// SubagentHandback has no last_assistant_message; the report was checked on PreToolUse.
// A mustNotMatch match inside «…» is a quotation and is skipped.
import { buildRegex } from "../templates.mjs";
import { violation } from "../ratchet.mjs";
import { matchesOutsideQuotes } from "../quotes.mjs";

function scopeAllows(scope, isSubagent) {
  const s = scope || "both";
  if (s === "both") return true;
  return s === (isSubagent ? "subagent" : "main");
}

export function answerText(ctx, call) {
  if (ctx.event === "PreToolUse") {
    if (call.toolName !== "SubagentHandback") return null;
    const message = (call.toolInput || {}).message;
    return typeof message === "string" ? message : null;
  }
  const text = ctx.input.last_assistant_message;
  return typeof text === "string" ? text : null;
}

export async function evaluate(check, ctx, call) {
  const isSubagent = ctx.event === "SubagentStop" || Boolean(ctx.agentType);
  if (!scopeAllows(check.params.scope, isSubagent)) return [];
  const text = answerText(ctx, call);
  if (text === null) return [];
  const p = check.params;
  const t = ctx.templateCtx;
  if (p.when) {
    const when = buildRegex(typeof p.when === "string" ? { regex: p.when } : p.when, t);
    if (!when.test(text)) return [];
  }
  const out = [];
  for (const entry of p.mustMatch || []) {
    const re = buildRegex(entry, t);
    if (!re.test(text)) out.push(violation(check.name, { rule: "mustMatch", text: re.display, detail: `the answer does not contain ${re.display}` }));
  }
  for (const entry of p.mustNotMatch || []) {
    const re = buildRegex(entry, t, "g");
    for (const m of matchesOutsideQuotes(text, re)) {
      out.push(violation(check.name, { rule: "mustNotMatch", text: m[0], detail: `the answer contains "${m[0].slice(0, 200)}" (pattern ${re.display})` }));
    }
  }
  return out;
}
