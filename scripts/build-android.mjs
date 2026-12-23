#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const localAppData =
  process.env.LOCALAPPDATA ??
  path.join(process.env.USERPROFILE ?? "", "AppData", "Local");

function resolveJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) {
    return process.env.JAVA_HOME;
  }
  const msJdkRoot = path.join(localAppData, "Programs", "Microsoft");
  if (fs.existsSync(msJdkRoot)) {
    const entries = fs
      .readdirSync(msJdkRoot)
      .filter((name) => name.startsWith("jdk-"));
    if (entries.length > 0) {
      return path.join(msJdkRoot, entries[0]);
    }
  }
  return process.env.JAVA_HOME ?? "";
}

function resolveAndroidHome() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  return path.join(localAppData, "Android", "Sdk");
}

function resolveNdkHome(androidHome) {
  if (process.env.NDK_HOME && fs.existsSync(process.env.NDK_HOME)) {
    return process.env.NDK_HOME;
  }
  const ndkRoot = path.join(androidHome, "ndk");
  if (fs.existsSync(ndkRoot)) {
    const versions = fs.readdirSync(ndkRoot).sort();
    if (versions.length > 0) {
      return path.join(ndkRoot, versions[versions.length - 1]);
    }
  }
  return process.env.NDK_HOME ?? "";
}

const javaHome = resolveJavaHome();
const androidHome = resolveAndroidHome();
const ndkHome = resolveNdkHome(androidHome);

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidHome,
  NDK_HOME: ndkHome,
  PATH: [
    javaHome ? path.join(javaHome, "bin") : "",
    androidHome ? path.join(androidHome, "platform-tools") : "",
    process.env.PATH ?? "",
  ]
    .filter(Boolean)
    .join(path.delimiter),
};

console.log("[android-build] 1/3 Building web frontend & Rust arm64-v8a library...");
spawnSync(
  "corepack",
  ["pnpm", "exec", "tauri", "android", "build", "--apk", "--target", "aarch64"],
  { cwd: rootDir, env, stdio: "inherit", shell: true }
);

const builtSo = path.join(
  rootDir,
  "src-tauri",
  "target",
  "aarch64-linux-android",
  "release",
  "libmusete_lib.so"
);
if (!fs.existsSync(builtSo)) {
  console.error(`[android-build] Missing compiled native library: ${builtSo}`);
  process.exit(1);
}

const jniDest = path.join(
  rootDir,
  "src-tauri",
  "gen",
  "android",
  "app",
  "src",
  "main",
  "jniLibs",
  "arm64-v8a",
  "libmusete_lib.so"
);
fs.mkdirSync(path.dirname(jniDest), { recursive: true });
fs.copyFileSync(builtSo, jniDest);
console.log("[android-build] 2/3 Copied libmusete_lib.so into jniLibs/arm64-v8a.");

console.log("[android-build] 3/3 Assembling signed Android APK via Gradle...");
const androidProjectDir = path.join(rootDir, "src-tauri", "gen", "android");
const gradleCmd = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew";
const gradleRes = spawnSync(gradleCmd, ["assembleArm64Release"], {
  cwd: androidProjectDir,
  env,
  stdio: "inherit",
  shell: true,
});

if (gradleRes.status !== 0) {
  process.exit(gradleRes.status ?? 1);
}

const apkPath = path.join(
  androidProjectDir,
  "app",
  "build",
  "outputs",
  "apk",
  "arm64",
  "release",
  "app-arm64-release.apk"
);
console.log(`\nOK: Android APK generated at:\n  ${apkPath}`);
