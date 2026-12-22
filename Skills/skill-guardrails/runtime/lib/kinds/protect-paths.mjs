// protect-paths: writing to the files of the rule checks needs the user's consent.
// Write and Edit are caught by path. Bash and PowerShell are caught by command text:
// the command names one of the paths and writes there (redirection, rm, mv, cp, rsync,
// tee, truncate, ln, sed -i, npm --prefix, node with a script that changes the checks).
import { globMatch } from "../paths.mjs";
import { violation } from "../ratchet.mjs";

const WRITING_SCRIPTS = /\b(merge-settings|build-configs|install-tools)\.mjs\b/;
const VERBS = /(^|[\s;&|(])(rm|mv|cp|rsync|tee|truncate|ln)(\s|$)/;

function prefixOf(pattern) {
  const cut = pattern.indexOf("**");
  const head = cut === -1 ? pattern : pattern.slice(0, cut);
  return head.replace(/\/+$/, "");
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function writesTo(segment, prefix) {
  if (!segment.includes(prefix)) return false;
  const redirect = new RegExp(`>>?\\|?\\s*['"]?[^\\s'"]*${escape(prefix)}`);
  if (redirect.test(segment)) return true;
  if (VERBS.test(segment)) return true;
  if (/\bsed\b/.test(segment) && /\s(-i\b|-i['"]|--in-place\b)/.test(segment)) return true;
  if (/\bnpm\b/.test(segment) && /--prefix\b/.test(segment)) return true;
  if (/\bnode\b/.test(segment) && WRITING_SCRIPTS.test(segment)) return true;
  return false;
}

export async function evaluate(check, ctx, call) {
  const patterns = check.params.paths || [];
  if (call.toolName === "Write" || call.toolName === "Edit") {
    if (!call.file || !call.file.rel) return [];
    if (!(await globMatch(patterns, call.file.rel))) return [];
    return [violation(check.name, { rule: "write", text: call.file.rel, detail: `writes to ${call.file.rel}` })];
  }
  if (call.toolName === "Bash" || call.toolName === "PowerShell") {
    const command = String((call.toolInput || {}).command || "");
    const segments = command.split(/\n|&&|\|\||;/);
    const out = [];
    for (const pattern of patterns) {
      const prefix = prefixOf(pattern);
      if (!prefix) continue;
      if (segments.some((segment) => writesTo(segment, prefix))) {
        out.push(violation(check.name, { rule: "command", text: prefix, detail: `command writes to ${prefix}: ${command.slice(0, 300)}` }));
      }
    }
    return out;
  }
  return [];
}
