#!/usr/bin/env node
/* global document, XMLSerializer */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { optimize } from "svgo";
import { buildGridSpec } from "./deck-grid-spec.mjs";

const SOURCE_SVG = path.resolve("assets/cards/la_baraja_vector.svg");
const OUTPUT_DIR = path.resolve("apps/client-ui/public/cards");
const PREVIEW_HTML = path.resolve(".artifacts/deck-preview.html");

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

async function main() {
  if (!fs.existsSync(SOURCE_SVG)) {
    throw new Error(`Source SVG not found: ${SOURCE_SVG}`);
  }
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const specs = buildGridSpec();
  const browser = await launchBrowser();
  const page = await browser.newPage();

  const fileUrl = "file:///" + SOURCE_SVG.replace(/\\/g, "/");
  console.log(`Loading ${SOURCE_SVG} in headless browser...`);
  await page.goto(fileUrl, { waitUntil: "load" });

  const rawSvgs = await page.evaluate((cardSpecs) => {
    const rootSvg = document.querySelector("svg");
    const svgRect = rootSvg.getBoundingClientRect();
    const scaleX = svgRect.width / 2871.6372;
    const scaleY = svgRect.height / 1306;

    // Expand cross-card <use> clones outside <defs>
    let expandedUse = true;
    while (expandedUse) {
      expandedUse = false;
      const useEls = Array.from(rootSvg.querySelectorAll("use")).filter(
        (u) => !u.closest("defs")
      );
      for (const u of useEls) {
        const href = u.getAttribute("xlink:href") || u.getAttribute("href");
        if (!href || !href.startsWith("#")) continue;
        const target = rootSvg.querySelector(`[id="${href.slice(1)}"]`);
        if (!target || target.closest("defs")) continue;

        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        const x = parseFloat(u.getAttribute("x") || "0");
        const y = parseFloat(u.getAttribute("y") || "0");
        const existingTransform = u.getAttribute("transform") || "";
        const translatePart = x !== 0 || y !== 0 ? `translate(${x},${y})` : "";
        const combined = [existingTransform, translatePart].filter(Boolean).join(" ");
        if (combined) g.setAttribute("transform", combined);
        const style = u.getAttribute("style");
        if (style) g.setAttribute("style", style);

        const targetClone = target.cloneNode(true);
        targetClone.removeAttribute("id");
        for (const sub of targetClone.querySelectorAll("[id]")) {
          sub.removeAttribute("id");
        }
        g.appendChild(targetClone);
        u.replaceWith(g);
        expandedUse = true;
      }
    }

    const visualSelector =
      "path, rect, circle, ellipse, line, polyline, polygon, text, image, use";
    const bodyLeaves = Array.from(rootSvg.querySelectorAll(visualSelector)).filter(
      (el) => !el.closest("defs")
    );

    let uidCounter = 1;
    const uidToBox = new Map();
    for (const el of bodyLeaves) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const uid = String(uidCounter++);
      el.setAttribute("data-extract-uid", uid);
      uidToBox.set(uid, {
        x1: (r.left - svgRect.left) / scaleX,
        y1: (r.top - svgRect.top) / scaleY,
        x2: (r.right - svgRect.left) / scaleX,
        y2: (r.bottom - svgRect.top) / scaleY,
      });
    }

    const results = {};

    for (const spec of cardSpecs) {
      const pad = 4;
      const [cx1, cy1, cx2, cy2] = [
        spec.x - pad,
        spec.y - pad,
        spec.x + spec.w + pad,
        spec.y + spec.h + pad,
      ];

      const clone = rootSvg.cloneNode(true);
      clone.setAttribute("viewBox", "0 0 207 318");
      clone.setAttribute("width", "207");
      clone.setAttribute("height", "318");
      clone.removeAttribute("sodipodi:docname");
      clone.removeAttribute("inkscape:version");
      clone.querySelector("sodipodi\\:namedview, namedview")?.remove();
      clone.querySelector("metadata")?.remove();

      const clonedLeaves = Array.from(
        clone.querySelectorAll(visualSelector)
      ).filter((el) => !el.closest("defs"));

      for (const cel of clonedLeaves) {
        const uid = cel.getAttribute("data-extract-uid");
        cel.removeAttribute("data-extract-uid");
        const box = uid ? uidToBox.get(uid) : null;
        if (!box || box.x2 < cx1 || box.x1 > cx2 || box.y2 < cy1 || box.y1 > cy2) {
          cel.remove();
        }
      }

      let removedGroup = true;
      while (removedGroup) {
        removedGroup = false;
        for (const g of clone.querySelectorAll("g")) {
          if (!g.closest("defs") && g.children.length === 0) {
            g.remove();
            removedGroup = true;
          }
        }
      }

      const defs = clone.querySelector("defs");
      const clipId = `card_clip_${spec.name}`;
      const clipPathEl = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
      clipPathEl.setAttribute("id", clipId);
      const clipRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      clipRect.setAttribute("x", "0");
      clipRect.setAttribute("y", "0");
      clipRect.setAttribute("width", "207");
      clipRect.setAttribute("height", "318");
      clipRect.setAttribute("rx", "15");
      clipRect.setAttribute("ry", "15");
      clipPathEl.appendChild(clipRect);
      defs.appendChild(clipPathEl);

      const clipWrapper = document.createElementNS("http://www.w3.org/2000/svg", "g");
      clipWrapper.setAttribute("clip-path", `url(#${clipId})`);
      const shiftGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
      shiftGroup.setAttribute("transform", `translate(${-spec.x}, ${-spec.y})`);

      for (const ch of Array.from(clone.children)) {
        if (ch.tagName.toLowerCase() !== "defs") shiftGroup.appendChild(ch);
      }
      clipWrapper.appendChild(shiftGroup);
      clone.appendChild(clipWrapper);

      // Prune unused defs
      const used = new Set();
      const attrNames = ["href", "xlink:href", "fill", "stroke", "filter", "clip-path", "mask"];
      const scanNode = (node) => {
        for (const el of [node, ...node.querySelectorAll("*")]) {
          for (const attr of attrNames) {
            const val = el.getAttribute(attr);
            if (!val) continue;
            for (const m of val.matchAll(/#([A-Za-z0-9_.-]+)/g)) used.add(m[1]);
          }
          const style = el.getAttribute("style");
          if (style) {
            for (const m of style.matchAll(/#([A-Za-z0-9_.-]+)/g)) used.add(m[1]);
          }
        }
      };
      scanNode(clipWrapper);

      let added = true;
      while (added) {
        added = false;
        for (const id of Array.from(used)) {
          const defEl = defs.querySelector(`[id="${id}"]`);
          if (!defEl) continue;
          const before = used.size;
          scanNode(defEl);
          if (used.size > before) added = true;
        }
      }

      for (const defChild of Array.from(defs.children)) {
        const id = defChild.getAttribute("id");
        const hasUsedDesc = Array.from(defChild.querySelectorAll("[id]")).some(
          (d) => used.has(d.getAttribute("id"))
        );
        if ((!id || !used.has(id)) && !hasUsedDesc) defChild.remove();
      }

      results[spec.name] = new XMLSerializer().serializeToString(clone);
    }
    return results;
  }, specs);

  await browser.close();

  for (const spec of specs) {
    const optimized = optimize(rawSvgs[spec.name], {
      multipass: true,
      plugins: [
        {
          name: "preset-default",
          params: {
            overrides: {
              cleanupIds: false,
              removeViewBox: false,
              removeHiddenElems: false,
              convertPathData: { floatPrecision: 2 },
            },
          },
        },
      ],
    });
    fs.writeFileSync(path.join(OUTPUT_DIR, `${spec.name}.svg`), optimized.data, "utf8");
  }

  fs.mkdirSync(path.dirname(PREVIEW_HTML), { recursive: true });
  const previewItems = specs
    .map(
      (s) =>
        `<figure style="margin:0;text-align:center"><img src="../apps/client-ui/public/cards/${s.name}.svg" alt="${s.name}" style="width:96px;height:auto;display:block" /><figcaption style="font:11px monospace">${s.name}</figcaption></figure>`
    )
    .join("");
  fs.writeFileSync(
    PREVIEW_HTML,
    `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Musete Deck Preview</title></head><body style="background:#1D3729;color:#F6F0E2;display:flex;flex-wrap:wrap;gap:12px;padding:20px">${previewItems}</body></html>`,
    "utf8"
  );
  console.log(`Extracted and optimized all 49 SVGs (preview: .artifacts/deck-preview.html).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
