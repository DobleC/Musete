#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const pkg = JSON.parse(
  fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
);
const version = pkg.version;

function runStep(cmd, args, label) {
  console.log(`[desktop-build] ${label}...`);
  const res = spawnSync(cmd, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: true,
  });
  if (res.status !== 0) {
    console.error(`[desktop-build] Failed during: ${label}`);
    process.exit(res.status ?? 1);
  }
}

runStep(
  "corepack",
  ["pnpm", "--filter", "@musete/client-ui", "build"],
  "1/2 Building web frontend"
);
runStep(
  "cargo",
  ["build", "--release", "--manifest-path", "src-tauri/Cargo.toml"],
  "2/2 Compiling native release binary"
);

const releaseDir = path.join(rootDir, "src-tauri", "target", "release");
if (process.platform === "win32") {
  const rawExe = path.join(releaseDir, "musete.exe");
  const arch = process.arch === "arm64" ? "arm64" : "x64";
  const namedExe = path.join(
    releaseDir,
    `Musete_${version}_windows_${arch}.exe`
  );
  fs.copyFileSync(rawExe, namedExe);
  console.log(`\nOK: Windows portable executable generated at:\n  ${namedExe}`);
} else {
  const rawBin = path.join(releaseDir, "musete");
  const osTag = process.platform === "darwin" ? "macos" : "linux";
  const namedBin = path.join(
    releaseDir,
    `Musete_${version}_${osTag}_${process.arch}`
  );
  fs.copyFileSync(rawBin, namedBin);
  console.log(`\nOK: Native portable binary generated at:\n  ${namedBin}`);
}
