// ESLint: one lintText call on "before" and "after" with the combined configuration.
// A message belongs to the record that has its rule in params.rules; no-restricted-syntax
// belongs to the record whose selector message equals the message text; anything else
// goes to the eslint-recommended preset record. Messages without a rule:
// fatal parse errors -> rule "fatal"; "... has no effect because you have
// 'noInlineConfig' ..." -> rule "inline-config"; "File ignored ..." -> dropped.
// Key text: the source between the start and the end of the reported range.
import { createEslint, lintText } from "../linters/eslint.mjs";
import { violation } from "../ratchet.mjs";
import { sliceRange } from "../content.mjs";
import { siblings } from "../registry.mjs";

function selectorsOf(check) {
  const value = (check.params.rules || {})["no-restricted-syntax"];
  if (!Array.isArray(value)) return [];
  return value.slice(1).filter((s) => s && typeof s === "object");
}

function fallbackOwner(checks) {
  return checks.find((c) => c.preset === "eslint-recommended") || checks.find((c) => c.severity === "report") || checks[0];
}

function ownerOf(checks, message) {
  if (message.ruleId === null || message.ruleId === undefined) {
    if (message.fatal) return { check: fallbackOwner(checks), rule: "fatal" };
    if (/has no effect because you have 'noInlineConfig'/.test(message.message)) {
      return { check: fallbackOwner(checks), rule: "inline-config" };
    }
    return null;
  }
  if (message.ruleId === "no-restricted-syntax") {
    const owner = checks.find((c) => selectorsOf(c).some((s) => s.message === message.message));
    if (owner) return { check: owner, rule: message.ruleId };
  } else {
    const owner = checks.find((c) => !c.preset && Object.prototype.hasOwnProperty.call(c.params.rules || {}, message.ruleId));
    if (owner) return { check: owner, rule: message.ruleId };
  }
  const preset = checks.find((c) => c.preset === "eslint-recommended");
  return preset ? { check: preset, rule: message.ruleId } : null;
}

function convert(checks, all, rel, text, messages) {
  const perCheck = new Map(checks.map((c) => [c.name, []]));
  for (const m of messages) {
    const owner = m.ruleId === null || m.ruleId === undefined ? ownerOf(checks, m) : ownerOf(all, m);
    if (!owner || !perCheck.has(owner.check.name)) continue;
    const found = sliceRange(text, m.line, m.column, m.endLine, m.endColumn);
    perCheck.get(owner.check.name).push(
      violation(owner.check.name, {
        rule: owner.rule,
        text: found,
        message: m.message,
        line: m.line ?? null,
        detail: `${rel} line ${m.line ?? "?"}: ${m.message}${m.ruleId ? ` (${m.ruleId})` : ""}`,
      }),
    );
  }
  return perCheck;
}

export async function lintContent(checks, ctx, file) {
  const eslint = await createEslint(ctx.checksDir, ctx.root);
  const all = siblings(ctx.registry, "eslint");
  const after = convert(checks, all, file.rel, file.after, await lintText(eslint, file.after, file.abs));
  const before = file.beforeExists ? convert(checks, all, file.rel, file.before, await lintText(eslint, file.before, file.abs)) : new Map();
  const results = new Map();
  for (const check of checks) {
    results.set(check.name, { check, before: before.get(check.name) || [], after: after.get(check.name) || [] });
  }
  return { results, failures: [] };
}
