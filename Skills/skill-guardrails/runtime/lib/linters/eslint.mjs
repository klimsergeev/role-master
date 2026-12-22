// ESLint through its Node.js API with the configuration of the rule checks only
// (overrideConfigFile): eslint.config.* files of the project are not read.
import { join } from "node:path";

const instances = new Map();

export async function createEslint(checksDir, root) {
  const configFile = join(checksDir, "config", "eslint", "eslint.config.mjs");
  const key = `${root}\n${configFile}`;
  if (!instances.has(key)) {
    const { ESLint } = await import("eslint");
    instances.set(key, new ESLint({ cwd: root, overrideConfigFile: configFile }));
  }
  return instances.get(key);
}

export async function lintText(eslint, text, abs) {
  const results = await eslint.lintText(text, { filePath: abs });
  return results.length ? results[0].messages : [];
}
