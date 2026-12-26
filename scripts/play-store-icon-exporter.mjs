import fs from "node:fs";
import path from "node:path";
import {
  buildAppIconHtml,
  buildFeatureGraphicHtml,
  buildIcoBufferFromPngs,
} from "./play-store-branding-templates.mjs";

const MIPMAP_SIZES = [
  { dir: "mipmap-mdpi", launcher: 48, fg: 108 },
  { dir: "mipmap-hdpi", launcher: 72, fg: 162 },
  { dir: "mipmap-xhdpi", launcher: 96, fg: 216 },
  { dir: "mipmap-xxhdpi", launcher: 144, fg: 324 },
  { dir: "mipmap-xxxhdpi", launcher: 192, fg: 432 },
];

const IOS_ICONS = [
  ["AppIcon-20x20@1x.png", 20],
  ["AppIcon-20x20@2x-1.png", 40],
  ["AppIcon-20x20@2x.png", 40],
  ["AppIcon-20x20@3x.png", 60],
  ["AppIcon-29x29@1x.png", 29],
  ["AppIcon-29x29@2x-1.png", 58],
  ["AppIcon-29x29@2x.png", 58],
  ["AppIcon-29x29@3x.png", 87],
  ["AppIcon-40x40@1x.png", 40],
  ["AppIcon-40x40@2x-1.png", 80],
  ["AppIcon-40x40@2x.png", 80],
  ["AppIcon-40x40@3x.png", 120],
  ["AppIcon-60x60@2x.png", 120],
  ["AppIcon-60x60@3x.png", 180],
  ["AppIcon-76x76@1x.png", 76],
  ["AppIcon-76x76@2x.png", 152],
  ["AppIcon-83.5x83.5@2x.png", 167],
  ["AppIcon-512@2x.png", 1024],
];

const DESKTOP_SPECS = [
  ["icon.png", 512],
  ["128x128@2x.png", 256],
  ["128x128.png", 128],
  ["32x32.png", 32],
  ["StoreLogo.png", 50],
  ["Square30x30Logo.png", 30],
  ["Square44x44Logo.png", 44],
  ["Square71x71Logo.png", 71],
  ["Square89x89Logo.png", 89],
  ["Square107x107Logo.png", 107],
  ["Square142x142Logo.png", 142],
  ["Square150x150Logo.png", 150],
  ["Square284x284Logo.png", 284],
  ["Square310x310Logo.png", 310],
];

async function renderMasterVariant512(brandPage, options) {
  await brandPage.setContent(buildAppIconHtml({ size: 512, ...options }), {
    waitUntil: "domcontentloaded",
  });
  await brandPage.waitForFunction(() => {
    const img = globalThis.document.querySelector("img");
    return Boolean(img && img.complete && img.naturalWidth > 0);
  });
  const buf = await brandPage.screenshot({
    clip: { x: 0, y: 0, width: 512, height: 512 },
    omitBackground: Boolean(options.transparentBg),
  });
  return `data:image/png;base64,${buf.toString("base64")}`;
}

async function resizeBatchInBrowser(brandPage, dataUrl, specs) {
  const results = await brandPage.evaluate(
    async ({ src, sizes }) => {
      const img = new globalThis.Image();
      img.src = src;
      await img.decode();
      return sizes.map((px) => {
        const c = globalThis.document.createElement("canvas");
        c.width = px;
        c.height = px;
        const ctx = c.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, px, px);
        return c.toDataURL("image/png").split(",")[1];
      });
    },
    { src: dataUrl, sizes: specs.map((s) => s.px) }
  );

  return results.map((b64, idx) => {
    const buf = Buffer.from(b64, "base64");
    for (const p of specs[idx].outPaths) {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, buf);
    }
    return { px: specs[idx].px, buffer: buf };
  });
}

export async function generateAllPlatformIconsAndFeatureGraphic({
  brandPage,
  rootDir,
  distDir,
  outDir,
}) {
  await brandPage.setViewportSize({ width: 1024, height: 1024 });

  const fullBleedUrl = await renderMasterVariant512(brandPage, {});
  const fgOnlyUrl = await renderMasterVariant512(brandPage, {
    foregroundOnly: true,
    transparentBg: true,
  });
  const desktopFramedUrl = await renderMasterVariant512(brandPage, {
    desktopFrame: true,
    transparentBg: true,
  });

  // 1. Mobile Full-Bleed: Play Store 512x512 + PWA maskable + Android mipmaps + iOS AppIcon
  const maskableTargets = [
    path.join(outDir, "icon-512x512.png"),
    path.join(rootDir, "apps/client-ui/public/icon-maskable-512.png"),
  ];
  if (fs.existsSync(distDir)) {
    maskableTargets.push(path.join(distDir, "icon-maskable-512.png"));
  }
  await resizeBatchInBrowser(brandPage, fullBleedUrl, [
    { px: 512, outPaths: maskableTargets },
    ...MIPMAP_SIZES.map((m) => ({
      px: m.launcher,
      outPaths: [
        path.join(rootDir, "src-tauri/gen/android/app/src/main/res", m.dir, "ic_launcher.png"),
        path.join(rootDir, "src-tauri/gen/android/app/src/main/res", m.dir, "ic_launcher_round.png"),
      ],
    })),
    ...IOS_ICONS.map(([fileName, px]) => ({
      px,
      outPaths: [path.join(rootDir, "src-tauri/icons/ios", fileName)],
    })),
  ]);

  // 2. Android Adaptive Foreground
  await resizeBatchInBrowser(
    brandPage,
    fgOnlyUrl,
    MIPMAP_SIZES.map((m) => ({
      px: m.fg,
      outPaths: [
        path.join(
          rootDir,
          "src-tauri/gen/android/app/src/main/res",
          m.dir,
          "ic_launcher_foreground.png"
        ),
      ],
    }))
  );

  // 3. Desktop (with yellow felt border) & Web favicon / PWA thumbnails
  const pwa192Targets = [path.join(rootDir, "apps/client-ui/public/icon-192.png")];
  if (fs.existsSync(distDir)) {
    pwa192Targets.push(path.join(distDir, "icon-192.png"));
  }
  const icoRendered = await resizeBatchInBrowser(brandPage, desktopFramedUrl, [
    ...DESKTOP_SPECS.map(([fileName, px]) => ({
      px,
      outPaths: [path.join(rootDir, "src-tauri/icons", fileName)],
    })),
    { px: 192, outPaths: pwa192Targets },
    ...[16, 48, 64].map((px) => ({ px, outPaths: [] })),
  ]);

  const icoEntries = [16, 32, 48, 64, 128, 256].map((px) => ({
    size: px,
    buffer: icoRendered.find((r) => r.px === px).buffer,
  }));
  fs.writeFileSync(
    path.join(rootDir, "src-tauri/icons/icon.ico"),
    buildIcoBufferFromPngs(icoEntries)
  );

  const webFaviconIco = buildIcoBufferFromPngs(
    [16, 32, 48].map((px) => ({
      size: px,
      buffer: icoRendered.find((r) => r.px === px).buffer,
    }))
  );

  const webTargets = [path.join(rootDir, "apps/client-ui/public")];
  if (fs.existsSync(distDir)) webTargets.push(distDir);
  for (const targetBase of webTargets) {
    fs.copyFileSync(
      path.join(rootDir, "src-tauri/icons/icon.png"),
      path.join(targetBase, "icon-512.png")
    );
    fs.writeFileSync(path.join(targetBase, "favicon.ico"), webFaviconIco);
  }

  // 4. Feature Graphic 1024x500
  await brandPage.setViewportSize({ width: 1024, height: 500 });
  await brandPage.setContent(buildFeatureGraphicHtml(), { waitUntil: "networkidle" });
  await brandPage.evaluate(() => globalThis.document.fonts.ready);
  await brandPage.screenshot({
    path: path.join(outDir, "feature-graphic-1024x500.png"),
    omitBackground: false,
  });
}
