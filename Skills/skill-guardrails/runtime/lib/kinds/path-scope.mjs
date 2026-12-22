// path-scope: a path that is written (Write, Edit) or read (Read, Glob, Grep) must be
// in an allowed place. Inside the project: `allow` and `allowByAgent` (globs from the
// root); outside it: `allowOutside` (absolute globs, "~" is the home folder).
import { locate, globMatch, expandHome } from "../paths.mjs";
import { fill } from "../templates.mjs";
import { violation } from "../ratchet.mjs";

function byAgent(map, agent) {
  if (!map || !agent) return [];
  const lower = agent.toLowerCase();
  for (const [key, value] of Object.entries(map)) {
    if (key.toLowerCase() === lower) return Array.isArray(value) ? value : [];
  }
  return [];
}

export async function evaluate(check, ctx, call) {
  const p = check.params;
  const access = p.access === "read" ? "read" : "write";
  const ti = call.toolInput || {};
  const rawPath = ti.file_path ?? ti.path ?? ctx.input.cwd;
  const loc = locate(ctx.root, rawPath);
  if (!loc) return [];
  const t = ctx.templateCtx;
  if (loc.rel !== null) {
    const allow = [...(p.allow || []), ...byAgent(p.allowByAgent, t.agent)].map((x) => fill(x, t));
    if (await globMatch(allow, loc.rel)) return [];
    return [
      violation(check.name, {
        rule: access,
        text: loc.rel,
        detail: `${access} path ${loc.rel} is not in: ${allow.join(", ") || "(nothing)"}`,
      }),
    ];
  }
  const outside = (p.allowOutside || []).map((x) => expandHome(fill(x, t)));
  if (outside.length && (await globMatch(outside, loc.abs))) return [];
  return [
    violation(check.name, {
      rule: access,
      text: loc.abs,
      detail: `${access} path ${loc.abs} is outside the project and not in: ${outside.join(", ") || "(nothing outside the project)"}`,
    }),
  ];
}
