#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const ICONS_DIR = path.resolve("src-tauri/icons");
const CARD_SVG = path.resolve("apps/client-ui/public/cards/oros_1.svg");

function buildIcoFromPng(pngBuffer) {
  // Standard ICO header (6 bytes) + 1 ICONDIRENTRY (16 bytes) + raw 256x256 PNG payload
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(1, 4); // Count: 1 image
  header.writeUInt8(0, 6);    // Width: 0 means 256px
  header.writeUInt8(0, 7);    // Height: 0 means 256px
  header.writeUInt8(0, 8);    // Color palette
  header.writeUInt8(0, 9);    // Reserved
  header.writeUInt16LE(1, 10); // Color planes
  header.writeUInt16LE(32, 12); // Bits per pixel (RGBA)
  header.writeUInt32LE(pngBuffer.length, 14); // Image size
  header.writeUInt32LE(22, 18); // Offset to PNG data
  return Buffer.concat([header, pngBuffer]);
}

async function main() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const cardDataUri =
    "data:image/svg+xml;base64," + fs.readFileSync(CARD_SVG).toString("base64");

  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  });

  const sizes = [
    { file: "32x32.png", px: 32 },
    { file: "128x128.png", px: 128 },
    { file: "128x128@2x.png", px: 256 },
  ];

  let png256 = null;

  for (const item of sizes) {
    const page = await browser.newPage({
      viewport: { width: item.px, height: item.px },
      deviceScaleFactor: 1,
    });
    await page.setContent(`
      <html>
        <body style="margin:0;width:${item.px}px;height:${item.px}px;display:flex;align-items:center;justify-content:center;background:transparent;">
          <div style="width:94%;height:94%;border-radius:22%;background:radial-gradient(circle at 30% 25%, #15803d, #064e3b);border:${Math.max(1, Math.round(item.px * 0.04))}px solid #f59e0b;box-sizing:border-box;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 2px 8px rgba(0,0,0,0.4);">
            <img src="${cardDataUri}" style="height:78%;width:auto;transform:rotate(-7deg);filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5));" />
          </div>
        </body>
      </html>
    `);
    const buf = await page.screenshot({ omitBackground: true, type: "png" });
    fs.writeFileSync(path.join(ICONS_DIR, item.file), buf);
    if (item.px === 256) png256 = buf;
    await page.close();
  }

  await browser.close();

  if (png256) {
    fs.writeFileSync(path.join(ICONS_DIR, "icon.ico"), buildIcoFromPng(png256));
  }
  console.log("Generated Tauri app icons in src-tauri/icons/.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
