// markdownlint library: lints strings without files on disk and without looking for
// configuration files in project folders. Inline <!-- markdownlint-... --> comments
// are ignored (noInlineConfig).
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

export async function runMarkdownlint(strings, config, customRulePaths, checksDir) {
  const { lint } = await import("markdownlint/promise");
  const require = createRequire(join(checksDir, "package.json"));
  const customRules = [];
  for (const rulePath of customRulePaths) {
    const loaded = require(resolve(checksDir, rulePath));
    const rule = loaded && loaded.default ? loaded.default : loaded;
    if (Array.isArray(rule)) customRules.push(...rule);
    else customRules.push(rule);
  }
  return lint({ strings, config, customRules, noInlineConfig: true });
}
