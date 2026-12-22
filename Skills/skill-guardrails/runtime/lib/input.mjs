// Reads the hook input: one JSON object on stdin.
import { readFileSync } from "node:fs";

export function readStdinJson() {
  const raw = readFileSync(0, "utf8");
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

// Reads a dotted field from tool_input; non-string values are serialized to JSON.
export function fieldText(toolInput, field) {
  if (!toolInput || !field) return "";
  let value = toolInput;
  for (const part of String(field).split(".")) {
    if (value === null || value === undefined) break;
    value = value[part];
  }
  if (value === undefined || value === null) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}
