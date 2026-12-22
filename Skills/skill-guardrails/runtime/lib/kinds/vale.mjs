// Vale: one run per text with the ProjectRules style; an alert belongs to the record
// whose params.rules lists its Check. Key text: Match. Vale cannot be told to ignore
// <!-- vale ... --> comments, so a new directive comment is itself a violation of the
// first vale record (rule "inline-directive").
import { runVale } from "../linters/vale.mjs";
import { violation } from "../ratchet.mjs";

const DIRECTIVE = /<!--\s*vale\b[^>]*-->/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const INLINE_CODE = /(`+)[^`]+?\1/g;

// A directive inside a code block or inline code is text, not a comment: Vale ignores it.
function directives(owner, rel, text) {
  const out = [];
  let fence = null;
  text.split("\n").forEach((line, i) => {
    const fenceMatch = line.match(FENCE);
    if (fence) {
      if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null;
      return;
    }
    if (fenceMatch) {
      fence = fenceMatch[1];
      return;
    }
    for (const m of line.replace(INLINE_CODE, (s) => " ".repeat(s.length)).matchAll(DIRECTIVE)) {
      out.push(
        violation(owner.name, {
          rule: "inline-directive",
          text: m[0],
          line: i + 1,
          detail: `${rel} line ${i + 1}: Vale directive comment ${m[0]}`,
        }),
      );
    }
  });
  return out;
}

function convert(checks, ctx, rel, text) {
  const perCheck = new Map(checks.map((c) => [c.name, []]));
  for (const alert of runVale(ctx.checksDir, ctx.root, rel, text)) {
    const owner = checks.find((c) => (c.params.rules || []).includes(alert.Check));
    if (!owner) continue;
    perCheck.get(owner.name).push(
      violation(owner.name, {
        rule: alert.Check,
        text: alert.Match,
        message: alert.Message,
        line: alert.Line,
        detail: `${rel} line ${alert.Line}: ${alert.Message}`,
      }),
    );
  }
  for (const v of directives(checks[0], rel, text)) perCheck.get(checks[0].name).push(v);
  return perCheck;
}

export async function lintContent(checks, ctx, file) {
  const after = convert(checks, ctx, file.rel, file.after);
  const before = file.beforeExists ? convert(checks, ctx, file.rel, file.before) : new Map();
  const results = new Map();
  for (const check of checks) {
    results.set(check.name, { check, before: before.get(check.name) || [], after: after.get(check.name) || [] });
  }
  return { results, failures: [] };
}
