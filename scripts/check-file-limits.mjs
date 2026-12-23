#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const MAX_EFFECTIVE_LINES = 280;
const ROOT_DIR = process.cwd();
const SCAN_DIRS = ["packages", "apps", "src-tauri/src", "scripts"];
const EXTENSIONS = new Set([".ts", ".tsx", ".rs", ".mjs"]);

/**
 * Counts effective lines (excluding blank lines and single-line comments).
 */
function countEffectiveLines(content) {
  const lines = content.split(/\r?\n/);
  let count = 0;
  let inBlockComment = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (inBlockComment) {
      if (line.includes("*/")) {
        inBlockComment = false;
      }
      continue;
    }

    if (line.startsWith("/*")) {
      if (!line.includes("*/")) {
        inBlockComment = true;
      }
      continue;
    }

    if (line.startsWith("//")) continue;
    count++;
  }
  return count;
}

function walkDir(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === "dist" ||
      entry.name === "target" ||
      entry.name === "gen"
    ) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, results);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

let violations = 0;
let checkedCount = 0;

for (const relDir of SCAN_DIRS) {
  const absDir = path.join(ROOT_DIR, relDir);
  const files = walkDir(absDir);
  for (const file of files) {
    checkedCount++;
    const content = fs.readFileSync(file, "utf8");
    const effectiveLines = countEffectiveLines(content);
    if (effectiveLines > MAX_EFFECTIVE_LINES) {
      const relFile = path.relative(ROOT_DIR, file);
      console.error(
        `[LIMIT EXCEEDED] ${relFile}: ${effectiveLines} effective lines (max allowed: ${MAX_EFFECTIVE_LINES})`
      );
      violations++;
    }
  }
}

if (violations > 0) {
  console.error(`\nFailed: ${violations} file(s) exceeded the ${MAX_EFFECTIVE_LINES}-line modularity limit.`);
  process.exit(1);
} else {
  console.log(`OK: Checked ${checkedCount} source files. All within <= ${MAX_EFFECTIVE_LINES} effective lines.`);
}
