import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(CURRENT_DIR, "../..");
export const ARTIFACTS_ARENA_DIR = path.join(ROOT_DIR, ".artifacts", "cpu-arena");

const MUS_ENGINE_ENTRY = path.join(ROOT_DIR, "packages", "mus-engine", "src", "index.ts");
const SHARED_PROTOCOL_ENTRY = path.join(
  ROOT_DIR,
  "packages",
  "shared-protocol",
  "src",
  "index.ts"
);

export const MUS_ENGINE_ENTRY_URL = pathToFileURL(MUS_ENGINE_ENTRY).href;
export const SHARED_PROTOCOL_ENTRY_URL = pathToFileURL(SHARED_PROTOCOL_ENTRY).href;

let hooksInstalled = false;
let cachedMusEnginePromise = null;
let cachedSharedProtocolPromise = null;

function isWorkspaceTypeScriptParent(parentURL) {
  if (typeof parentURL !== "string") return false;
  return (
    parentURL.includes("/packages/mus-engine/") ||
    parentURL.includes("/packages/shared-protocol/") ||
    parentURL.includes("\\packages\\mus-engine\\") ||
    parentURL.includes("\\packages\\shared-protocol\\")
  );
}

/**
 * Installs synchronous Node 22+ module resolution hooks in the current thread
 * (main CLI thread or `node:worker_threads` worker) so internal `.js` specifiers
 * and `@musete/*` workspace imports resolve directly to `.ts` sources at native V8 speed.
 */
export function registerWorkspaceTsHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "@musete/mus-engine") {
        return { url: MUS_ENGINE_ENTRY_URL, shortCircuit: true };
      }
      if (specifier === "@musete/shared-protocol") {
        return { url: SHARED_PROTOCOL_ENTRY_URL, shortCircuit: true };
      }
      if (
        specifier.startsWith(".") &&
        specifier.endsWith(".js") &&
        isWorkspaceTypeScriptParent(context.parentURL)
      ) {
        const tsUrl = new URL(`${specifier.slice(0, -3)}.ts`, context.parentURL);
        if (fs.existsSync(fileURLToPath(tsUrl))) {
          return { url: tsUrl.href, shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
  });
}

registerWorkspaceTsHooks();

/**
 * Dynamically imports `@musete/mus-engine` directly from TypeScript source.
 */
export async function loadMusEngine() {
  registerWorkspaceTsHooks();
  if (!cachedMusEnginePromise) {
    cachedMusEnginePromise = import(MUS_ENGINE_ENTRY_URL);
  }
  return cachedMusEnginePromise;
}

/**
 * Dynamically imports `@musete/shared-protocol` directly from TypeScript source.
 */
export async function loadSharedProtocol() {
  registerWorkspaceTsHooks();
  if (!cachedSharedProtocolPromise) {
    cachedSharedProtocolPromise = import(SHARED_PROTOCOL_ENTRY_URL);
  }
  return cachedSharedProtocolPromise;
}
