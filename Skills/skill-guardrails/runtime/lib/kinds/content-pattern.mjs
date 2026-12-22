// content-pattern: the text of a file must not contain a pattern (mustNotMatch, each
// match is a violation keyed by the matched text) or must contain one (mustMatch).
// Patterns are JavaScript regular expressions: for Cyrillic use (?<![\p{L}\p{N}]) and
// (?![\p{L}\p{N}]) with the "u" flag instead of \b. A mustNotMatch match inside «…» is skipped.
import { buildRegex } from "../templates.mjs";
import { violation } from "../ratchet.mjs";
import { lineOf } from "../content.mjs";
import { matchesOutsideQuotes } from "../quotes.mjs";

function scan(check, ctx, rel, text) {
  const out = [];
  for (const entry of check.params.mustNotMatch || []) {
    const re = buildRegex(entry, ctx.templateCtx, "g");
    for (const m of matchesOutsideQuotes(text, re)) {
      const line = lineOf(text, m.index);
      out.push(
        violation(check.name, {
          rule: "mustNotMatch",
          text: m[0],
          line,
          detail: `${rel} line ${line}: found "${m[0].slice(0, 200)}" (pattern ${re.display})`,
        }),
      );
    }
  }
  for (const entry of check.params.mustMatch || []) {
    const re = buildRegex(entry, ctx.templateCtx);
    if (!re.test(text)) {
      out.push(violation(check.name, { rule: "mustMatch", text: re.display, detail: `${rel}: no match for pattern ${re.display}` }));
    }
  }
  return out;
}

export async function lintContent(checks, ctx, file) {
  const results = new Map();
  for (const check of checks) {
    results.set(check.name, {
      check,
      before: file.beforeExists ? scan(check, ctx, file.rel, file.before) : [],
      after: scan(check, ctx, file.rel, file.after),
    });
  }
  return { results, failures: [] };
}
