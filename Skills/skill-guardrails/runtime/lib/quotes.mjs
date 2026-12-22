// A phrase inside «…» quotes is a quotation (of a rule, of a check), not the author's own
// words: phrase checks skip such matches. Only guillemets: straight quotes and "> " lines
// have no unambiguous opening mark. A quote does not span lines and does not nest.
const QUOTE = /«[^«»\n]*»/g;

// [start, end) ranges of the quotes in the text, in UTF-16 indexes.
export function quoteRanges(text) {
  return Array.from(text.matchAll(QUOTE), (m) => [m.index, m.index + m[0].length]);
}

// True when the match lies strictly between « and ».
export function insideQuote(ranges, index, length) {
  return ranges.some(([start, end]) => index > start && index + length < end);
}

// All matches of a global regex outside quotes.
export function matchesOutsideQuotes(text, re) {
  const ranges = quoteRanges(text);
  return Array.from(text.matchAll(re)).filter((m) => m[0] !== "" && !insideQuote(ranges, m.index, m[0].length));
}

// Vale alert: Line from 1, Span — first and last column from 1, in characters (code points).
export function valeAlertInQuote(text, alert) {
  const line = text.split("\n")[alert.Line - 1];
  if (line === undefined || !Array.isArray(alert.Span)) return false;
  const chars = Array.from(line);
  const start = chars.slice(0, alert.Span[0] - 1).join("").length;
  const end = chars.slice(0, alert.Span[1]).join("").length;
  return insideQuote(quoteRanges(line), start, end - start);
}
