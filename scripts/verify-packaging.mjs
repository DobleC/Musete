#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();

function assertFileExists(relPath) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required file: ${relPath}`);
  }
  return fs.readFileSync(full, "utf8");
}

// 1. Verify Tauri v2 Desktop & Bundle Configuration (T5.2)
const tauriConfRaw = assertFileExists("src-tauri/tauri.conf.json");
const tauriConf = JSON.parse(tauriConfRaw);

if (tauriConf.identifier !== "com.musete.app") {
  throw new Error("Invalid bundle identifier in src-tauri/tauri.conf.json");
}
if (!tauriConf.bundle?.active) {
  throw new Error("Tauri bundle.active must be true");
}
const requiredResourceKeys = [
  "../apps/client-ui/dist/index.html",
  "../apps/client-ui/dist/assets/*",
  "../apps/client-ui/dist/cards/*",
  "../apps/client-ui/dist/fonts/*",
];
for (const key of requiredResourceKeys) {
  if (!tauriConf.bundle?.resources?.[key]) {
    throw new Error(
      `Tauri bundle.resources must map ${key} to preserve subdirectories for the embedded LAN HTTP server`
    );
  }
}

for (const iconRel of tauriConf.bundle.icon ?? []) {
  assertFileExists(path.join("src-tauri", iconRel));
}

// 2. Verify Tauri v2 Capabilities (Desktop & Mobile)
const defaultCap = JSON.parse(assertFileExists("src-tauri/capabilities/default.json"));
const mobileCap = JSON.parse(assertFileExists("src-tauri/capabilities/mobile.json"));

if (!defaultCap.permissions?.includes("core:default")) {
  throw new Error("default.json capability must include core:default");
}
if (!mobileCap.platforms?.includes("android") || !mobileCap.platforms?.includes("iOS")) {
  throw new Error("mobile.json capability must target android and iOS");
}

// 3. Verify Android Manifest permissions & Cleartext LAN traffic (T5.3)
const androidManifest = assertFileExists(
  "src-tauri/gen/android/app/src/main/AndroidManifest.xml"
);
const requiredAndroidSnippets = [
  "android.permission.INTERNET",
  "android.permission.ACCESS_NETWORK_STATE",
  "android.permission.ACCESS_WIFI_STATE",
  "android.permission.CHANGE_WIFI_MULTICAST_STATE",
  "android.permission.WAKE_LOCK",
  'android:usesCleartextTraffic="true"',
];
for (const snippet of requiredAndroidSnippets) {
  if (!androidManifest.includes(snippet)) {
    throw new Error(`AndroidManifest.xml is missing required entry: ${snippet}`);
  }
}
if (androidManifest.includes("LEANBACK_LAUNCHER")) {
  throw new Error(
    "AndroidManifest.xml must not include LEANBACK_LAUNCHER (prevents accidental Android TV requirement in Play Store)"
  );
}

const androidBuildGradle = assertFileExists(
  "src-tauri/gen/android/app/build.gradle.kts"
);
if (!androidBuildGradle.includes("targetSdk = 35")) {
  throw new Error("build.gradle.kts must target Android API 35+ for Google Play Store");
}

const androidMainActivity = assertFileExists(
  "src-tauri/gen/android/app/src/main/java/com/musete/app/MainActivity.kt"
);
for (const snippet of [
  "PARTIAL_WAKE_LOCK",
  "createWifiLock",
  "createMulticastLock",
  "FLAG_KEEP_SCREEN_ON",
]) {
  if (!androidMainActivity.includes(snippet)) {
    throw new Error(`MainActivity.kt is missing required Android LAN lock: ${snippet}`);
  }
}

// 4. Verify iOS Info.ios.plist Local Network & Bonjour mDNS (T5.3)
const iosPlist = assertFileExists("src-tauri/Info.ios.plist");
const requiredIosSnippets = [
  "NSLocalNetworkUsageDescription",
  "NSBonjourServices",
  "_musete._tcp",
  "NSAllowsLocalNetworking",
];
for (const snippet of requiredIosSnippets) {
  if (!iosPlist.includes(snippet)) {
    throw new Error(`Info.ios.plist is missing required entry: ${snippet}`);
  }
}

// 5. Verify PWA Web App Manifest, Service Worker & Offline WOFF2 Fonts (T5.1 / T-UI-1.1)
assertFileExists("apps/client-ui/public/manifest.webmanifest");
assertFileExists("apps/client-ui/public/sw.js");
assertFileExists("apps/client-ui/public/cards/reverso.svg");
assertFileExists("apps/client-ui/public/fonts/fraunces-latin-wght-normal.woff2");
assertFileExists("apps/client-ui/public/fonts/source-sans-3-latin-wght-normal.woff2");
assertFileExists("apps/client-ui/public/fonts/ibm-plex-mono-latin-600-normal.woff2");

console.log(
  "OK: Verified Desktop (Windows/macOS/Linux), Mobile (Android/iOS), and Offline PWA packaging configurations."
);
