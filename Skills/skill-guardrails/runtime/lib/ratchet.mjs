// "Before / after" comparison: only violations that appeared in this change count.
// A violation key is "check name|linter rule|found text"; the text is lower-cased with
// whitespace collapsed, so moving an old violation or changing its case is not new.

export function normalizeText(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}

// Builds a violation with its key. `text` is the found text, `message` the fallback.
export function violation(checkName, { rule, text, message, line = null, detail }) {
  let keyText = normalizeText(text);
  if (!keyText) keyText = normalizeText(message);
  return {
    rule,
    key: `${checkName}|${rule}|${keyText}`,
    line,
    detail: detail ?? message ?? "",
  };
}

function countKeys(list) {
  const counts = new Map();
  for (const item of list) counts.set(item.key, (counts.get(item.key) || 0) + 1);
  return counts;
}

// New violations: keys whose count grew. For a key that grew by N, the last N
// occurrences "after" (in file order) are reported.
export function newViolations(before, after) {
  const beforeCounts = countKeys(before);
  const afterCounts = countKeys(after);
  const growth = new Map();
  for (const [key, count] of afterCounts) {
    const diff = count - (beforeCounts.get(key) || 0);
    if (diff > 0) growth.set(key, diff);
  }
  if (growth.size === 0) return [];
  const ordered = [...after].map((v, i) => ({ v, i })).sort((x, y) => (x.v.line ?? 0) - (y.v.line ?? 0) || x.i - y.i);
  const picked = [];
  for (let i = ordered.length - 1; i >= 0; i--) {
    const { v } = ordered[i];
    const left = growth.get(v.key) || 0;
    if (left > 0) {
      picked.push(v);
      growth.set(v.key, left - 1);
    }
  }
  return picked.reverse();
}
