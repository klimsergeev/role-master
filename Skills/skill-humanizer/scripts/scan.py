#!/usr/bin/env python3
"""Scanner for English and Russian prose.

Cleans invisible characters and special spaces, optionally straightens curly
quotes and the ellipsis character, counts dashes, and flags with their line
numbers the traces listed in traces.json (citation and chat traces,
placeholders and notes, markup) and the English stock words and phrases listed
in ai-words-en.json.
The language is required: the traces are checked for both languages, the
English word lists only with --lang en; there are no Russian word lists, the
Russian lists are checked by hand.
It never replaces words: the editor decides what each flagged place needs.

Usage:
    python3 scan.py --lang {ru,en} [--straighten] [--clean-out PATH]
                    [--words PATH] [--traces PATH] [--max-hits N] FILE
    python3 scan.py --lang {ru,en} - < text.txt   (text from standard input)
"""

import argparse
import bisect
import json
import re
import sys
from collections import Counter
from pathlib import Path

INVISIBLE = {
    0x061C: "arabic letter mark",
    0x200B: "zero width space",
    0x200C: "zero width non-joiner",
    0x200D: "zero width joiner",
    0x200E: "left-to-right mark",
    0x200F: "right-to-left mark",
    0x202A: "left-to-right embedding",
    0x202B: "right-to-left embedding",
    0x202C: "pop directional formatting",
    0x202D: "left-to-right override",
    0x202E: "right-to-left override",
    0x2060: "word joiner",
    0x2066: "left-to-right isolate",
    0x2067: "right-to-left isolate",
    0x2068: "first strong isolate",
    0x2069: "pop directional isolate",
    0xFEFF: "zero width no-break space",
    0xE200: "private-use citation marker",
    0xE201: "private-use citation marker",
    0xE202: "private-use citation marker",
    0xE203: "private-use citation marker",
    0xE204: "private-use citation marker",
    0xEA01: "private-use citation marker",
    0xEA02: "private-use citation marker",
}

SPECIAL_SPACES = {
    0x00A0: "no-break space",
    0x2002: "en space",
    0x2003: "em space",
    0x2004: "three-per-em space",
    0x2005: "four-per-em space",
    0x2006: "six-per-em space",
    0x2007: "figure space",
    0x2008: "punctuation space",
    0x2009: "thin space",
    0x200A: "hair space",
    0x202F: "narrow no-break space",
    0x205F: "medium mathematical space",
    0x3000: "ideographic space",
}

LINE_SEPARATORS = {0x2028: "line separator", 0x2029: "paragraph separator"}

STRAIGHTEN = {
    "‘": "'",
    "’": "'",
    "“": '"',
    "”": '"',
    "…": "...",
}

PROTECTED_PATTERNS = (
    r"```.*?(?:```|\Z)",
    r"`[^`\n]+`",
    r"https?://[^\s<>\"')\]]*[^\s<>\"')\].,;:!?]",
)


def is_emoji(ch):
    cp = ord(ch)
    return (
        0x1F000 <= cp <= 0x1FAFF
        or 0x2600 <= cp <= 0x27BF
        or 0x2B00 <= cp <= 0x2BFF
        or cp in (0xFE0F, 0x20E3)
    )


def protected_spans(text):
    spans = []
    for pattern in PROTECTED_PATTERNS:
        for m in re.finditer(pattern, text, re.DOTALL):
            spans.append((m.start(), m.end()))
    spans.sort()
    merged = []
    for start, end in spans:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


def split_segments(text, spans):
    pos = 0
    for start, end in spans:
        if pos < start:
            yield text[pos:start], False
        yield text[start:end], True
        pos = end
    if pos < len(text):
        yield text[pos:], False


def clean_prose(seg, straighten, stats):
    out = []
    last = len(seg) - 1
    for i, ch in enumerate(seg):
        cp = ord(ch)
        if cp in INVISIBLE:
            keep_joiner = (
                cp == 0x200D
                and 0 < i < last
                and is_emoji(seg[i - 1])
                and is_emoji(seg[i + 1])
            )
            if keep_joiner:
                out.append(ch)
            else:
                stats["invisible"][cp] += 1
            continue
        if cp in SPECIAL_SPACES:
            stats["spaces"][cp] += 1
            out.append(" ")
        elif cp in LINE_SEPARATORS:
            stats["spaces"][cp] += 1
            out.append("\n")
        elif straighten and ch in STRAIGHTEN:
            stats["straightened"][cp] += 1
            out.append(STRAIGHTEN[ch])
        else:
            out.append(ch)
    return "".join(out)


def count_in_protected(seg, stats):
    for ch in seg:
        cp = ord(ch)
        if cp in INVISIBLE:
            stats["protected_invisible"][cp] += 1
        elif cp in SPECIAL_SPACES or cp in LINE_SEPARATORS:
            stats["protected_spaces"][cp] += 1


def clean_text(text, straighten):
    stats = {
        "invisible": Counter(),
        "spaces": Counter(),
        "straightened": Counter(),
        "protected_invisible": Counter(),
        "protected_spaces": Counter(),
    }
    parts = []
    for seg, protected in split_segments(text, protected_spans(text)):
        if protected:
            count_in_protected(seg, stats)
            parts.append(seg)
        else:
            parts.append(clean_prose(seg, straighten, stats))
    return "".join(parts), stats


def mask(text, spans):
    chars = list(text)
    for start, end in spans:
        for i in range(start, end):
            if chars[i] != "\n":
                chars[i] = " "
    return "".join(chars)


def phrase_regex(phrase):
    tokens = []
    for token in phrase.split():
        tokens.append("['’]".join(re.escape(p) for p in token.split("'")))
    return r"\s+".join(tokens)


def compile_entry(kind, name, value):
    if kind == "words":
        alternatives = sorted([name] + list(value), key=len, reverse=True)
        body = "|".join(phrase_regex(a) for a in alternatives)
        return re.compile(r"(?<!\w)(?:" + body + r")(?!\w)", re.IGNORECASE)
    return re.compile(value, re.IGNORECASE | re.MULTILINE)


def load_groups(path, lang):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    groups = []
    for group_name, group in data["groups"].items():
        if group.get("lang", lang) != lang:
            continue
        for name, value in group["entries"].items():
            groups.append(
                (group["level"], group_name, name, compile_entry(group["kind"], name, value))
            )
    return groups


def find_hits(text, groups, levels):
    starts = [0] + [m.end() for m in re.finditer("\n", text)]
    lines = text.split("\n")
    hits = []
    for level, group_name, name, regex in groups:
        if level not in levels:
            continue
        for m in regex.finditer(text):
            line_no = bisect.bisect_right(starts, m.start())
            line = lines[line_no - 1]
            col = m.start() - starts[line_no - 1]
            snippet = line[max(0, col - 40): col + len(m.group(0)) + 40].strip()
            hits.append(
                {
                    "pos": m.start(),
                    "line": line_no,
                    "level": level,
                    "group": group_name,
                    "name": name,
                    "found": " ".join(m.group(0).split()),
                    "snippet": snippet,
                }
            )
    hits.sort(key=lambda h: h["pos"])
    return hits


def describe(counter, names):
    if not counter:
        return "0"
    total = sum(counter.values())
    detail = ", ".join(
        "U+%04X %s x%d" % (cp, names.get(cp, "line or paragraph separator"), n)
        for cp, n in sorted(counter.items())
    )
    return "%d (%s)" % (total, detail)


def print_hits(title, hits, max_hits):
    print("")
    print("%s: %d hits, %d distinct entries" % (title, len(hits), len({(h["group"], h["name"]) for h in hits})))
    for hit in hits[:max_hits]:
        print(
            '  line %d [%s] %s -> "%s" | %s'
            % (hit["line"], hit["group"], hit["name"], hit["found"], hit["snippet"])
        )
    if len(hits) > max_hits:
        print("  ... %d more hits not listed (raise --max-hits)" % (len(hits) - max_hits))


def main():
    parser = argparse.ArgumentParser(description="Scan English or Russian prose for AI-writing traces. Never replaces words.")
    parser.add_argument("source", help="path of the text file, or - for standard input")
    parser.add_argument("--lang", required=True, choices=["ru", "en"], help="language of the text: en checks the English word lists and the traces, ru checks only the traces (the Russian word lists are checked by hand)")
    parser.add_argument("--words", default=str(Path(__file__).with_name("ai-words-en.json")), help="path of the English word lists")
    parser.add_argument("--traces", default=str(Path(__file__).with_name("traces.json")), help="path of the traces checked for every language")
    parser.add_argument("--straighten", action="store_true", help="turn curly quotes and the ellipsis character outside code and URLs into straight quotes and three dots")
    parser.add_argument("--clean-out", help="write the cleaned text to this path; it must differ from the source file")
    parser.add_argument("--max-hits", type=int, default=200, help="most hits listed per level")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    if args.source == "-":
        raw = sys.stdin.buffer.read().decode("utf-8", errors="replace")
    else:
        raw = Path(args.source).read_bytes().decode("utf-8", errors="replace")
        if args.clean_out and Path(args.clean_out).resolve() == Path(args.source).resolve():
            parser.error("--clean-out must differ from the source file")

    text, stats = clean_text(raw, args.straighten)
    spans = protected_spans(text)
    prose = mask(text, spans)
    words = len(re.findall(r"[^\W_]+(?:['’][^\W_]+)*", prose))

    if args.clean_out:
        with open(args.clean_out, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)

    print("SCAN REPORT (line numbers refer to the cleaned text)")
    print("language: %s" % args.lang)
    print("words, approximate: %d" % words)

    print("")
    print("Cleaning")
    print("  invisible characters removed: " + describe(stats["invisible"], INVISIBLE))
    print("  special spaces replaced: " + describe(stats["spaces"], {**SPECIAL_SPACES, **LINE_SEPARATORS}))
    print("  invisible characters left inside code or URLs: " + describe(stats["protected_invisible"], INVISIBLE))
    print("  special spaces left inside code or URLs: " + describe(stats["protected_spaces"], {**SPECIAL_SPACES, **LINE_SEPARATORS}))
    if args.straighten:
        print("  straightened: " + describe(stats["straightened"], {ord(k): "character" for k in STRAIGHTEN}))
    else:
        print("  straightening was not requested")
    if args.clean_out:
        print("  cleaned text written to: " + args.clean_out)

    em_dashes = prose.count("—") + prose.count("―")
    spaced_en = len(re.findall(r"(?<=\S) – (?=\S)", prose))
    double_hyphen = len(re.findall(r"(?<=\S) ?-- ?(?=\S)", prose))
    spaced_hyphen = len(re.findall(r"(?<=\S) - (?=\S)", prose))
    curly = sum(prose.count(c) for c in "‘’“”")
    ellipsis_chars = prose.count("…")
    hashtags = len(re.findall(r"(?<![\w&])#[^\W\d_]\w*", prose))
    emoji_lines = sum(
        1 for line in prose.split("\n") if line.strip() and is_emoji(line.strip()[0])
    )

    def per_hundred(n):
        return "%.2f" % (n * 100.0 / words) if words else "0"

    print("")
    print("Typography in prose (counts, no verdict)")
    print("  em dashes: %d (%s per 100 words)" % (em_dashes, per_hundred(em_dashes)))
    print("  spaced en dashes: %d" % spaced_en)
    print("  double hyphens used as dashes: %d" % double_hyphen)
    print("  spaced hyphens used as dashes: %d" % spaced_hyphen)
    print("  curly quotes and apostrophes: %d" % curly)
    print("  ellipsis characters: %d" % ellipsis_chars)
    print("  hashtags: %d" % hashtags)
    print("  lines starting with an emoji: %d" % emoji_lines)

    groups = load_groups(args.traces, args.lang)
    if args.lang == "en":
        groups += load_groups(args.words, args.lang)
    prose_hits = find_hits(prose, groups, ("strong", "weak"))
    strong = [h for h in prose_hits if h["level"] == "strong"]
    weak = [h for h in prose_hits if h["level"] == "weak"]
    residue = find_hits(prose, groups, ("residue",))
    artifacts = find_hits(text, groups, ("artifact",))
    markup = find_hits(text, groups, ("markup",))

    if args.lang == "ru":
        print("")
        print("Word lists: the scanner has no Russian word lists and did not check them; check the Russian lists by hand")
    else:
        print_hits("Strong markers", strong, args.max_hits)
        print_hits("Weak markers (ordinary words, meaningful only in clusters)", weak, args.max_hits)
        print_hits("Chat and draft residue (judge by context)", residue, args.max_hits)
    print_hits("Artifacts of a chatbot or an unfinished draft", artifacts, args.max_hits)
    print_hits("Markup (a sign only if the target text is plain)", markup, args.max_hits)

    if args.lang == "ru":
        return

    print("")
    print("Paragraphs with strong markers")
    found = False
    line_starts = [0] + [x.end() for x in re.finditer("\n", prose)]
    for m in re.finditer(r"(?:[^\n]+\n?)+", prose):
        inside = [h for h in strong if m.start() <= h["pos"] < m.end()]
        if inside:
            found = True
            first_line = bisect.bisect_right(line_starts, m.start())
            distinct = len({(h["group"], h["name"]) for h in inside})
            print("  paragraph at line %d: %d distinct entries, %d hits" % (first_line, distinct, len(inside)))
    if not found:
        print("  none")


if __name__ == "__main__":
    main()
