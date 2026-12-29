#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const args = new Set(process.argv.slice(2));
const skipRust = args.has("--skip-rust");
const buildAab = args.has("--aab") || !args.has("--apk");
const buildApk = args.has("--apk") || args.has("--all") || !args.has("--aab");
const isDebugToolsBuild =
  process.env.VITE_MUSETE_DEBUG === "true" || args.has("--debug");
const rustProfileDir = isDebugToolsBuild ? "debug" : "release";

if (buildAab && isDebugToolsBuild) {
  console.error(
    "[android-build] ERROR: Refusing to build Play Store .aab with VITE_MUSETE_DEBUG=true."
  );
  process.exit(1);
}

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
  CARGO_PROFILE_RELEASE_DEBUG: "1",
  CARGO_PROFILE_RELEASE_STRIP: "none",
  PATH: [
    javaHome ? path.join(javaHome, "bin") : "",
    androidHome ? path.join(androidHome, "platform-tools") : "",
    process.env.PATH ?? "",
  ]
    .filter(Boolean)
    .join(path.delimiter),
};

const builtSo = path.join(
  rootDir,
  "src-tauri",
  "target",
  "aarch64-linux-android",
  rustProfileDir,
  "libmusete_lib.so"
);

if (!skipRust) {
  console.log(
    `[android-build] 1/3 Building web frontend & Rust arm64-v8a library (${rustProfileDir})...`
  );
  const prevMtimeMs = fs.existsSync(builtSo) ? fs.statSync(builtSo).mtimeMs : 0;
  const tauriModeFlag = args.has("--aab") ? "--aab" : "--apk";
  const tauriArgs = [
    "pnpm",
    "exec",
    "tauri",
    "android",
    "build",
    tauriModeFlag,
    ...(isDebugToolsBuild ? ["--debug"] : []),
    "--target",
    "aarch64",
  ];
  const tauriRes = spawnSync("corepack", tauriArgs, {
    cwd: rootDir,
    env,
    stdio: "inherit",
    shell: true,
  });
  const builtFreshSo =
    fs.existsSync(builtSo) && fs.statSync(builtSo).mtimeMs > prevMtimeMs;
  if (tauriRes.status !== 0 && !(process.platform === "win32" && builtFreshSo)) {
    console.error("[android-build] Tauri/Cargo Android compilation failed.");
    process.exit(tauriRes.status ?? 1);
  }
  if (tauriRes.status !== 0 && process.platform === "win32" && builtFreshSo) {
    console.log(
      "[android-build] Rust library compiled cleanly; bypassing Windows symlink error via direct copy."
    );
  }
} else {
  console.log("[android-build] 1/3 Skipping Rust compilation (--skip-rust)...");
}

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

if (!isDebugToolsBuild && ndkHome && fs.existsSync(ndkHome)) {
  const stripBinName = process.platform === "win32" ? "llvm-strip.exe" : "llvm-strip";
  const prebuiltRoot = path.join(ndkHome, "toolchains", "llvm", "prebuilt");
  if (fs.existsSync(prebuiltRoot)) {
    const hostDirs = fs.readdirSync(prebuiltRoot);
    for (const host of hostDirs) {
      const candidate = path.join(prebuiltRoot, host, "bin", stripBinName);
      if (fs.existsSync(candidate)) {
        spawnSync(candidate, ["--strip-debug", jniDest], { stdio: "inherit" });
        break;
      }
    }
  }
}
console.log(
  isDebugToolsBuild
    ? "[android-build] 2/3 Copied unstripped debug libmusete_lib.so into jniLibs/arm64-v8a."
    : "[android-build] 2/3 Copied & stripped libmusete_lib.so into jniLibs/arm64-v8a."
);

const androidProjectDir = path.join(rootDir, "src-tauri", "gen", "android");
if (androidHome && fs.existsSync(androidHome)) {
  const escapedSdk = androidHome.replace(/\\/g, "\\\\").replace(/:/g, "\\:");
  fs.writeFileSync(
    path.join(androidProjectDir, "local.properties"),
    `sdk.dir=${escapedSdk}\n`,
    "utf8"
  );
}
const keystorePropsPath = path.join(androidProjectDir, "keystore.properties");
if (fs.existsSync(keystorePropsPath)) {
  console.log("[android-build] Signing mode: UPLOAD KEYSTORE (keystore.properties detected)");
} else {
  console.log(
    "[android-build] Signing mode: DEBUG FALLBACK (run `pnpm run android:keystore` before Play Store upload)"
  );
}

const gradleTasks = [];
if (buildAab) gradleTasks.push("bundleArm64Release");
if (buildApk) {
  gradleTasks.push(
    isDebugToolsBuild ? "assembleArm64Debug" : "assembleArm64Release"
  );
}

console.log(`[android-build] 3/3 Running Gradle tasks: ${gradleTasks.join(", ")}...`);
const gradleCmd = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew";
const gradleRes = spawnSync(gradleCmd, gradleTasks, {
  cwd: androidProjectDir,
  env,
  stdio: "inherit",
  shell: true,
});

if (gradleRes.status !== 0) {
  process.exit(gradleRes.status ?? 1);
}

const pkgVersion = JSON.parse(
  fs.readFileSync(path.join(rootDir, "package.json"), "utf8")
).version;

if (buildAab) {
  const aabCandidates = [
    path.join(androidProjectDir, "app", "build", "outputs", "bundle", "arm64Release", "app-arm64-release.aab"),
    path.join(androidProjectDir, "app", "build", "outputs", "bundle", "release", "app-release.aab"),
  ];
  const aabPath = aabCandidates.find((p) => fs.existsSync(p)) ?? aabCandidates[0];
  const namedAabPath = path.join(
    path.dirname(aabPath),
    `Musete_${pkgVersion}_android_arm64.aab`
  );
  if (fs.existsSync(aabPath)) {
    fs.copyFileSync(aabPath, namedAabPath);
  }
  console.log(`\nOK: Play Store Android App Bundle (.aab) generated at:\n  ${namedAabPath}`);
}

if (buildApk) {
  const apkVariantDir = isDebugToolsBuild ? "debug" : "release";
  const apkRawName = isDebugToolsBuild
    ? "app-arm64-debug.apk"
    : "app-arm64-release.apk";
  const apkPath = path.join(
    androidProjectDir,
    "app",
    "build",
    "outputs",
    "apk",
    "arm64",
    apkVariantDir,
    apkRawName
  );
  const apkSuffix = isDebugToolsBuild ? "_DEBUG" : "";
  const namedApkPath = path.join(
    path.dirname(apkPath),
    `Musete_${pkgVersion}_android_arm64${apkSuffix}.apk`
  );
  if (fs.existsSync(apkPath)) {
    fs.copyFileSync(apkPath, namedApkPath);
  }
  console.log(`\nOK: Android APK generated at:\n  ${namedApkPath}`);
}
