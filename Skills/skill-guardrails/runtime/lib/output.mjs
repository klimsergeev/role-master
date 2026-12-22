// Turns violations into hook output. Texts for Claude are English statements of fact;
// texts for the user (systemMessage) are Russian and start with "Проверка правил:".

export const MAX_MESSAGE = 9000;
const MAX_LISTED = 10;
const ORDER = { block: 0, ask: 1, report: 2 };

function sourceLine(check) {
  const s = check.source || {};
  if (!s.file) return null;
  const section = s.section ? `, section "${s.section}"` : "";
  return `Rule (${s.file}${section}): "${s.quote || ""}"`;
}

function checkText(entry, shown) {
  const { check, violations } = entry;
  const lines = [`Project rule check ${check.name}`];
  const rule = sourceLine(check);
  if (rule) lines.push(rule);
  lines.push("Found:");
  for (const v of violations.slice(0, shown)) lines.push(`- ${v.detail}`);
  if (violations.length > shown) lines.push(`- and ${violations.length - shown} more`);
  const m = check.message || {};
  if (m.fix) lines.push(`Fix: ${m.fix}`);
  if (m.stopAndAsk) lines.push(`Stop and ask the user: ${m.stopAndAsk}`);
  return lines.join("\n");
}

// One text for several checks, blocking first, cut to MAX_MESSAGE by whole violations.
export function joinTexts(entries) {
  const sorted = [...entries].sort((a, b) => (ORDER[a.severity] ?? 3) - (ORDER[b.severity] ?? 3));
  const shown = sorted.map((e) => Math.min(MAX_LISTED, e.violations.length));
  const render = () => sorted.map((e, i) => checkText(e, shown[i])).join("\n\n");
  let text = render();
  while (text.length > MAX_MESSAGE) {
    let widest = -1;
    for (let i = 0; i < shown.length; i++) if (shown[i] > 1 && (widest === -1 || shown[i] > shown[widest])) widest = i;
    if (widest === -1) break;
    shown[widest]--;
    text = render();
  }
  if (text.length > MAX_MESSAGE) text = text.slice(0, MAX_MESSAGE - 1) + "…";
  return text;
}

export function failureMessage(failures) {
  if (!failures.length) return null;
  const parts = failures.map((f) => `${f.check ? f.check.name : "запускатель"}: ${f.message}`);
  return `Проверка правил: сбой проверки, вызов не заблокирован — ${parts.join("; ")}.`;
}

function withSystemMessage(out, messages) {
  const list = messages.filter(Boolean);
  if (list.length) out.systemMessage = list.join("\n");
  return out;
}

// PreToolUse: deny if anything blocks, ask if anything asks, otherwise context for Claude.
export function preToolUseOutput(entries, failures) {
  const failure = failureMessage(failures);
  if (!entries.length) return withSystemMessage({}, [failure]);
  const text = joinTexts(entries);
  const hasBlock = entries.some((e) => e.severity === "block");
  const hasAsk = entries.some((e) => e.severity === "ask");
  const out = { hookSpecificOutput: { hookEventName: "PreToolUse" } };
  if (hasBlock) {
    out.hookSpecificOutput.permissionDecision = "deny";
    out.hookSpecificOutput.permissionDecisionReason = text;
  } else if (hasAsk) {
    out.hookSpecificOutput.permissionDecision = "ask";
    out.hookSpecificOutput.permissionDecisionReason = text;
  } else {
    out.hookSpecificOutput.additionalContext = text;
  }
  return withSystemMessage(out, [failure]);
}

export function decisionOf(output) {
  const h = output && output.hookSpecificOutput;
  if (h && h.permissionDecision) return h.permissionDecision;
  if (output && output.decision === "block") return "block";
  return null;
}

export function namesOf(entries) {
  return [...new Set(entries.map((e) => e.check.name))].join(", ");
}

// Stop and SubagentStop. `guard` says whether this stop already continued after a block
// and whether the blocking violations are the same as last time.
export function stopOutput(eventName, entries, failures, { stopHookActive, sameAsLastBlock }) {
  const failure = failureMessage(failures);
  const blocking = entries.filter((e) => e.severity === "block");
  const asking = entries.filter((e) => e.severity === "ask");
  if (blocking.length) {
    if (stopHookActive && sameAsLastBlock) {
      return {
        output: withSystemMessage({}, [
          `Проверка правил: ход отпущен, чтобы не зациклиться — нарушения остались после повторной блокировки: ${namesOf(blocking)}.`,
          failure,
        ]),
        blocked: false,
        released: true,
      };
    }
    const askNote = asking.length ? `Проверка правил: ${namesOf(asking)} — на конце хода «спросить» работает как «сообщить».` : null;
    return {
      output: withSystemMessage({ decision: "block", reason: joinTexts(entries) }, [askNote, failure]),
      blocked: true,
      released: false,
    };
  }
  if (entries.length) {
    if (stopHookActive) {
      return {
        output: withSystemMessage({}, [`Проверка правил: замечания без блокировки: ${namesOf(entries)}.`, failure]),
        blocked: false,
        released: false,
      };
    }
    const askNote = asking.length ? `Проверка правил: ${namesOf(asking)} — на конце хода «спросить» работает как «сообщить».` : null;
    return {
      output: withSystemMessage({ hookSpecificOutput: { hookEventName: eventName, additionalContext: joinTexts(entries) } }, [askNote, failure]),
      blocked: false,
      released: false,
    };
  }
  return { output: withSystemMessage({}, [failure]), blocked: false, released: false };
}
