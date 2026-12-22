// turn-requires-tool-call: if the user message of this turn matches `trigger`, the turn
// must contain a call of `tool` whose tool_input fields equal `fieldEquals`. Values may
// use {group:<name>} from named groups of the trigger.
import { readPrompt, readCalls } from "../state.mjs";
import { buildRegex, fill } from "../templates.mjs";
import { violation } from "../ratchet.mjs";

function equal(a, b, caseInsensitive) {
  const x = String(a ?? "");
  const y = String(b ?? "");
  return caseInsensitive ? x.toLowerCase() === y.toLowerCase() : x === y;
}

export async function evaluate(check, ctx) {
  const p = check.params;
  const prompt = readPrompt(ctx.sessionId, ctx.promptId);
  if (typeof prompt !== "string") return [];
  const caseInsensitive = p.caseInsensitive !== false;
  const trigger = buildRegex({ regex: p.trigger, flags: caseInsensitive ? "i" : "" }, ctx.templateCtx);
  const m = trigger.exec(prompt);
  if (!m) return [];
  const groups = m.groups || {};
  const t = { ...ctx.templateCtx, groups };
  const expected = {};
  for (const [field, value] of Object.entries(p.fieldEquals || {})) expected[field] = fill(value, t);
  const calls = readCalls(ctx.sessionId, ctx.promptId);
  const found = calls.some(
    (call) =>
      call.tool_name === p.tool &&
      Object.entries(expected).every(([field, value]) => equal(call.tool_input && call.tool_input[field], value, caseInsensitive)),
  );
  if (found) return [];
  const wanted = JSON.stringify(expected);
  return [
    violation(check.name, {
      rule: "missing-call",
      text: wanted,
      detail: `the user message matched the trigger, but this turn has no ${p.tool} call with ${wanted}`,
    }),
  ];
}
