#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const rootDir = process.cwd();
const cardSvgPath = path.join(rootDir, "apps/client-ui/public/cards/oros_1.svg");
const androidResDir = path.join(rootDir, "src-tauri/gen/android/app/src/main/res");

async function launchBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const exe of candidates) {
    if (fs.existsSync(exe)) {
      return chromium.launch({ executablePath: exe });
    }
  }
  return chromium.launch();
}

function buildIconHtml(cardDataUri, mode) {
  const isForeground = mode === "foreground";
  // Scaled +10% larger so the rotated card fills ~88-90% of the visible icon height (~5% top/bottom margin)
  const cardHeightPct = isForeground ? 55.0 : 81.0;
  const backgroundCss = isForeground
    ? "background: transparent;"
    : "background: radial-gradient(circle at 50% 48%, #1e7a46 0%, #105830 58%, #083b1e 100%);";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    ${backgroundCss}
  }
  .card-wrap {
    height: ${cardHeightPct}vh;
    aspect-ratio: 207 / 318;
    transform: rotate(-10deg);
    border-radius: 5.2% / 3.4%;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.52), 0 3px 8px rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ffffff;
  }
  .card-wrap img {
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
</head>
<body>
  <div class="card-wrap">
    <img src="${cardDataUri}" alt="Oros 1" />
  </div>
</body>
</html>`;
}

async function main() {
  const cardSvgRaw = fs.readFileSync(cardSvgPath, "utf8");
  const cardDataUri = `data:image/svg+xml;base64,${Buffer.from(cardSvgRaw, "utf8").toString("base64")}`;

  const mipmapSpecs = [
    { folder: "mipmap-mdpi", legacySize: 48, fgSize: 108 },
    { folder: "mipmap-hdpi", legacySize: 72, fgSize: 162 },
    { folder: "mipmap-xhdpi", legacySize: 96, fgSize: 216 },
    { folder: "mipmap-xxhdpi", legacySize: 144, fgSize: 324 },
    { folder: "mipmap-xxxhdpi", legacySize: 192, fgSize: 432 },
  ];

  const browser = await launchBrowser();
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const page = await context.newPage();

  await page.setContent(buildIconHtml(cardDataUri, "legacy"), { waitUntil: "load" });
  for (const spec of mipmapSpecs) {
    await page.setViewportSize({ width: spec.legacySize, height: spec.legacySize });
    const dir = path.join(androidResDir, spec.folder);
    fs.mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, "ic_launcher.png"), omitBackground: false });
    await page.screenshot({ path: path.join(dir, "ic_launcher_round.png"), omitBackground: false });
  }

  await page.setContent(buildIconHtml(cardDataUri, "foreground"), { waitUntil: "load" });
  for (const spec of mipmapSpecs) {
    await page.setViewportSize({ width: spec.fgSize, height: spec.fgSize });
    const dir = path.join(androidResDir, spec.folder);
    await page.screenshot({ path: path.join(dir, "ic_launcher_foreground.png"), omitBackground: true });
  }

  await browser.close();

  const bgXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient
                android:type="radial"
                android:centerX="54"
                android:centerY="52"
                android:gradientRadius="64">
                <item android:offset="0.0" android:color="#FF1E7A46" />
                <item android:offset="0.6" android:color="#FF105830" />
                <item android:offset="1.0" android:color="#FF083B1E" />
            </gradient>
        </aapt:attr>
    </path>
</vector>
`;
  fs.writeFileSync(path.join(androidResDir, "drawable", "ic_launcher_background.xml"), bgXml, "utf8");

  const oldRobotFg = path.join(androidResDir, "drawable-v24", "ic_launcher_foreground.xml");
  if (fs.existsSync(oldRobotFg)) {
    fs.unlinkSync(oldRobotFg);
  }

  const anydpiDir = path.join(androidResDir, "mipmap-anydpi-v26");
  if (fs.existsSync(anydpiDir)) {
    fs.rmSync(anydpiDir, { recursive: true, force: true });
  }

  console.log("Generated borderless Android launcher icons.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
