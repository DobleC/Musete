#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const androidRoot = path.join(rootDir, "src-tauri", "gen", "android");
const keystorePath = path.join(androidRoot, "upload-keystore.jks");
const propsPath = path.join(androidRoot, "keystore.properties");

function resolveJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) {
    return process.env.JAVA_HOME;
  }
  const localAppData =
    process.env.LOCALAPPDATA ??
    path.join(process.env.USERPROFILE ?? "", "AppData", "Local");
  const msJdkRoot = path.join(localAppData, "Programs", "Microsoft");
  if (fs.existsSync(msJdkRoot)) {
    const entries = fs
      .readdirSync(msJdkRoot)
      .filter((name) => name.startsWith("jdk-"));
    if (entries.length > 0) {
      return path.join(msJdkRoot, entries[0]);
    }
  }
  return "";
}

if (fs.existsSync(keystorePath) && fs.existsSync(propsPath)) {
  console.log(
    `OK: El keystore de Play Store ya existe en:\n  - ${keystorePath}\n  - ${propsPath}`
  );
  process.exit(0);
}

const javaHome = resolveJavaHome();
const keytoolBin = javaHome
  ? path.join(javaHome, "bin", process.platform === "win32" ? "keytool.exe" : "keytool")
  : "keytool";

const password =
  process.env.MUSETE_KEYSTORE_PASSWORD ??
  crypto.randomBytes(18).toString("base64url");
const keyAlias = "musete-upload";
const dname = "CN=Musete, OU=Mobile, O=Musete, L=Madrid, ST=Madrid, C=ES";

console.log("[keystore] Generando upload-keystore.jks (RSA 2048, validez 10000 días)...");
const res = spawnSync(
  keytoolBin,
  [
    "-genkeypair",
    "-v",
    "-keystore",
    keystorePath,
    "-storetype",
    "PKCS12",
    "-alias",
    keyAlias,
    "-keyalg",
    "RSA",
    "-keysize",
    "2048",
    "-validity",
    "10000",
    "-storepass",
    password,
    "-keypass",
    password,
    "-dname",
    dname,
  ],
  { stdio: "inherit" }
);

if (res.status !== 0) {
  console.error("ERROR: No se pudo generar el keystore con keytool.");
  process.exit(res.status ?? 1);
}

const propsContent = [
  `storePassword=${password}`,
  `keyPassword=${password}`,
  `keyAlias=${keyAlias}`,
  `storeFile=../upload-keystore.jks`,
  "",
].join("\n");

fs.writeFileSync(propsPath, propsContent, "utf8");

console.log(`\nOK: Keystore de subida para Google Play creado con éxito:`);
console.log(`  Keystore:   ${keystorePath}`);
console.log(`  Properties: ${propsPath}`);
console.log(
  `  IMPORTANTE: Haz una copia de seguridad segura de ambos archivos fuera del ordenador.`
);
