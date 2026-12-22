// ShellCheck: one run per text with -S style and the optional checks of all records;
// a finding belongs to the record that lists its code in params.codes; an error or
// warning nobody lists goes to the shellcheck-warning preset record; the rest is
// dropped. ShellCheck cannot be told to ignore "# shellcheck disable=" comments, so a
// new one is itself a violation of the first shellcheck record ("inline-directive").
import { runShellcheck } from "../linters/shellcheck.mjs";
import { toolPath, siblings } from "../registry.mjs";
import { violation } from "../ratchet.mjs";
import { sliceRange } from "../content.mjs";

const DIRECTIVE = /#\s*shellcheck\s+disable=\S+/g;

function dialectFor(checks, rel, text) {
  if (/^#!/.test(text)) return null;
  if (rel.endsWith(".bash")) return "bash";
  const withShell = checks.find((c) => c.params.defaultShell);
  return withShell ? withShell.params.defaultShell : "sh";
}

function ownerOf(checks, comment) {
  const direct = checks.find((c) => (c.params.codes || []).map(Number).includes(Number(comment.code)));
  if (direct) return direct;
  if (comment.level === "error" || comment.level === "warning") {
    return checks.find((c) => c.preset === "shellcheck-warning") || null;
  }
  return null;
}

function convert(checks, ctx, rel, text) {
  const bin = toolPath(ctx.registry, "shellcheck");
  const all = siblings(ctx.registry, "shellcheck");
  const optional = [...new Set(checks.flatMap((c) => c.params.optional || []))];
  const perCheck = new Map(checks.map((c) => [c.name, []]));
  for (const c of runShellcheck(bin, text, { optional, dialect: dialectFor(checks, rel, text) })) {
    const owner = ownerOf(all, c);
    if (!owner || !perCheck.has(owner.name)) continue;
    perCheck.get(owner.name).push(
      violation(owner.name, {
        rule: `SC${c.code}`,
        text: sliceRange(text, c.line, c.column, c.endLine, c.endColumn),
        message: c.message,
        line: c.line,
        detail: `${rel} line ${c.line}: ${c.level}: ${c.message} (SC${c.code})`,
      }),
    );
  }
  text.split("\n").forEach((line, i) => {
    for (const m of line.matchAll(DIRECTIVE)) {
      perCheck.get(checks[0].name).push(
        violation(checks[0].name, {
          rule: "inline-directive",
          text: m[0],
          line: i + 1,
          detail: `${rel} line ${i + 1}: ShellCheck directive comment ${m[0]}`,
        }),
      );
    }
  });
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
