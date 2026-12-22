// Placeholders in check parameters: {projectRoot}, {agent}, {agentLower},
// {subagentLower}, {home}, {group:<name>}. Inside regular expressions the
// substituted value is escaped.
import { homedir } from "node:os";

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const TOKEN = /\{(projectRoot|agent|agentLower|subagentLower|home|group:[A-Za-z_][A-Za-z0-9_]*)\}/g;

export function makeContext({ projectRoot, agentType, mainSessionName, subagentType, groups }) {
  const agent = agentType || mainSessionName || "main";
  return {
    projectRoot,
    agent,
    agentLower: agent.toLowerCase(),
    subagentLower: subagentType ? String(subagentType).toLowerCase() : "",
    home: homedir(),
    groups: groups || {},
  };
}

export function fill(text, ctx, { regex = false } = {}) {
  if (typeof text !== "string") return text;
  return text.replace(TOKEN, (whole, name) => {
    let value;
    if (name.startsWith("group:")) {
      value = ctx.groups ? ctx.groups[name.slice(6)] : undefined;
    } else {
      value = ctx[name];
    }
    if (value === undefined || value === null) value = "";
    return regex ? escapeRegex(value) : String(value);
  });
}

// Deep replacement of {projectRoot} and {home} in sample inputs (selftest).
export function fillDeep(value, replacements) {
  if (typeof value === "string") {
    let out = value;
    for (const [token, replacement] of Object.entries(replacements)) {
      out = out.split(token).join(replacement);
    }
    return out;
  }
  if (Array.isArray(value)) return value.map((v) => fillDeep(v, replacements));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = fillDeep(v, replacements);
    return out;
  }
  return value;
}

// Builds a RegExp from a { regex, flags } entry after filling placeholders.
// `display` keeps the pattern as written, for messages (RegExp#source escapes "/").
export function buildRegex(entry, ctx, extraFlags = "") {
  const source = fill(entry.regex, ctx, { regex: true });
  const flags = Array.from(new Set(((entry.flags || "") + extraFlags).split(""))).join("");
  const re = new RegExp(source, flags);
  re.display = source;
  return re;
}
