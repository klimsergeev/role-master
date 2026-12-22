// Ruff: one run per text; a finding belongs to the record that lists its code in
// params.rules, otherwise to the ruff-default preset record; "invalid-syntax" without a
// preset goes to the first ruff record with severity report. Key text: the source from
// location to end_location.
import { runRuff } from "../linters/ruff.mjs";
import { toolPath, siblings } from "../registry.mjs";
import { violation } from "../ratchet.mjs";
import { sliceRange } from "../content.mjs";

function ownerOf(checks, code) {
  const direct = checks.find((c) => !c.preset && (c.params.rules || []).includes(code));
  if (direct) return direct;
  const preset = checks.find((c) => c.preset === "ruff-default");
  if (preset) return preset;
  if (code === "invalid-syntax") return checks.find((c) => c.severity === "report") || checks[0];
  return null;
}

function convert(checks, ctx, rel, text) {
  const bin = toolPath(ctx.registry, "ruff");
  const all = siblings(ctx.registry, "ruff");
  const perCheck = new Map(checks.map((c) => [c.name, []]));
  for (const d of runRuff(bin, ctx.checksDir, ctx.root, rel, text)) {
    const code = d.code || "invalid-syntax";
    const owner = code === "invalid-syntax" && !all.some((c) => c.preset === "ruff-default") ? ownerOf(checks, code) : ownerOf(all, code);
    if (!owner || !perCheck.has(owner.name)) continue;
    const loc = d.location || {};
    const end = d.end_location || {};
    perCheck.get(owner.name).push(
      violation(owner.name, {
        rule: code,
        text: sliceRange(text, loc.row, loc.column, end.row, end.column),
        message: d.message,
        line: loc.row ?? null,
        detail: `${rel} line ${loc.row ?? "?"}: ${d.message} (${code})`,
      }),
    );
  }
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
