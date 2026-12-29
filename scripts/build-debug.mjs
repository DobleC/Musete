#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const args = new Set(process.argv.slice(2));
const env = {
  ...process.env,
  VITE_MUSETE_DEBUG: "true",
};

function run(cmd, cmdArgs, label) {
  console.log(`[debug-build] ${label} (VITE_MUSETE_DEBUG=true)...`);
  const res = spawnSync(cmd, cmdArgs, {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
    shell: true,
  });
  if (res.status !== 0) {
    console.error(`[debug-build] Failed during: ${label}`);
    process.exit(res.status ?? 1);
  }
}

if (args.has("--dev")) {
  run(
    "corepack",
    ["pnpm", "--filter", "@musete/client-ui", "dev"],
    "Starting Vite dev server with debug tools"
  );
} else if (args.has("--web")) {
  run(
    "corepack",
    ["pnpm", "--filter", "@musete/client-ui", "build"],
    "Building Web PWA with debug tools"
  );
} else if (args.has("--desktop")) {
  run(
    "node",
    ["scripts/build-desktop.mjs"],
    "Building Desktop binary with debug tools"
  );
} else if (args.has("--desktop-bundle")) {
  run(
    "corepack",
    ["pnpm", "exec", "tauri", "build", "--debug"],
    "Building Desktop native debug bundle (Windows/macOS/Linux)"
  );
} else if (args.has("--android")) {
  run(
    "node",
    ["scripts/build-android.mjs", "--apk"],
    "Building Android APK with debug tools"
  );
} else if (args.has("--ios")) {
  run(
    "corepack",
    ["pnpm", "exec", "tauri", "ios", "build", "--debug"],
    "Building iOS debug app with debug tools"
  );
} else {
  console.error(
    "Usage: node scripts/build-debug.mjs [--dev | --web | --desktop | --desktop-bundle | --android | --ios]"
  );
  process.exit(1);
}
