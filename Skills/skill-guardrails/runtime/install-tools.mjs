#!/usr/bin/env node
// Installs the programs listed in .claude/rule-checks/tools.json (Ruff, ShellCheck)
// from their GitHub release archives into .claude/rule-checks/bin/:
// download with the system curl, SHA-256 check, tar -xzf, copy with mode 755,
// version check over the whole `--version` output. Archives and unpacked folders are
// removed afterwards.
//   node install-tools.mjs --project <root>
// Exit code 0 when every program is installed and reports its version, 1 otherwise.
import { spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, rmSync, copyFileSync, chmodSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i !== -1 ? process.argv[i + 1] : null;
}

function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function install(name, spec, checksDir) {
  const platform = `${process.platform}-${process.arch}`;
  const asset = spec.assets && spec.assets[platform];
  if (!asset) return { ok: false, line: `${name}: no archive for ${platform} in tools.json` };
  const downloadDir = join(checksDir, "state", "download");
  const archive = join(downloadDir, `${name}-${spec.version}.tar.gz`);
  const unpackDir = join(downloadDir, `${name}-${spec.version}`);
  mkdirSync(downloadDir, { recursive: true });
  try {
    const curl = spawnSync("curl", ["-fsSL", "-o", archive, asset.url], { encoding: "utf8" });
    if (curl.status !== 0) return { ok: false, line: `${name}: download failed: ${(curl.stderr || "").trim()}` };
    const actual = sha256File(archive);
    if (actual !== asset.sha256) {
      return { ok: false, line: `${name}: SHA-256 mismatch, expected ${asset.sha256}, got ${actual}` };
    }
    rmSync(unpackDir, { recursive: true, force: true });
    mkdirSync(unpackDir, { recursive: true });
    const tar = spawnSync("tar", ["-xzf", archive, "-C", unpackDir], { encoding: "utf8" });
    if (tar.status !== 0) return { ok: false, line: `${name}: unpacking failed: ${(tar.stderr || "").trim()}` };
    const binDir = join(checksDir, "bin");
    mkdirSync(binDir, { recursive: true });
    const target = join(binDir, name);
    copyFileSync(join(unpackDir, asset.binaryPathInArchive), target);
    chmodSync(target, 0o755);
    const version = spawnSync(target, ["--version"], { encoding: "utf8" });
    const output = `${version.stdout || ""}${version.stderr || ""}`.trim();
    const wanted = String(spec.version).replace(/^v/, "");
    if (version.status !== 0 || !output.includes(wanted)) {
      return { ok: false, line: `${name}: installed, but --version does not report ${wanted}: ${output.split("\n").join(" ")}` };
    }
    const versionLine = output.split("\n").find((l) => l.includes(wanted)) || output;
    return { ok: true, line: `${name}: ok ${spec.version} -> .claude/rule-checks/bin/${name} (${versionLine.trim()})` };
  } finally {
    rmSync(archive, { force: true });
    rmSync(unpackDir, { recursive: true, force: true });
  }
}

function main() {
  const project = argValue("--project");
  if (!project) {
    console.error("usage: node install-tools.mjs --project <root>");
    process.exitCode = 2;
    return;
  }
  const checksDir = join(resolve(project), ".claude", "rule-checks");
  const toolsFile = join(checksDir, "tools.json");
  if (!existsSync(toolsFile)) {
    console.log("tools.json is missing: nothing to install");
    return;
  }
  const tools = JSON.parse(readFileSync(toolsFile, "utf8"));
  let failed = false;
  for (const [name, spec] of Object.entries(tools)) {
    const result = install(name, spec, checksDir);
    console.log(result.line);
    if (!result.ok) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}

main();
