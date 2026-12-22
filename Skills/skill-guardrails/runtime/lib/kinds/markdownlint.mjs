// markdownlint: one combined configuration of all markdownlint records
// ({ default: false } plus their rules), one library call on "before" and "after".
// A finding belongs to the record that has its rule among params.rules keys.
// Key text: errorContext, otherwise errorDetail.
import { runMarkdownlint } from "../linters/markdownlint.mjs";
import { violation } from "../ratchet.mjs";

function ownerOf(checks, ruleNames) {
  for (const check of checks) {
    const keys = Object.keys(check.params.rules || {}).map((k) => k.toLowerCase());
    const hit = ruleNames.find((name) => keys.includes(name.toLowerCase()));
    if (hit) return { check, rule: hit };
  }
  return null;
}

function convert(checks, rel, errors) {
  const perCheck = new Map(checks.map((c) => [c.name, []]));
  for (const e of errors || []) {
    const owner = ownerOf(checks, e.ruleNames || []);
    if (!owner) continue;
    const description = e.errorDetail ? `${e.ruleDescription}: ${e.errorDetail}` : e.ruleDescription;
    perCheck.get(owner.check.name).push(
      violation(owner.check.name, {
        rule: owner.rule,
        text: e.errorContext || e.errorDetail,
        message: description,
        line: e.lineNumber,
        detail: `${rel} line ${e.lineNumber}: ${description}`,
      }),
    );
  }
  return perCheck;
}

export async function lintContent(checks, ctx, file) {
  const config = { default: false };
  const customRules = new Set();
  for (const check of checks) {
    Object.assign(config, check.params.rules || {});
    for (const path of check.params.customRules || []) customRules.add(path);
  }
  const strings = { after: file.after };
  if (file.beforeExists) strings.before = file.before;
  const raw = await runMarkdownlint(strings, config, [...customRules], ctx.checksDir);
  const after = convert(checks, file.rel, raw.after);
  const before = file.beforeExists ? convert(checks, file.rel, raw.before) : new Map();
  const results = new Map();
  for (const check of checks) {
    results.set(check.name, { check, before: before.get(check.name) || [], after: after.get(check.name) || [] });
  }
  return { results, failures: [] };
}
