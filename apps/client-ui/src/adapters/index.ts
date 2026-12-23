import type { PlatformAdapter } from "./platform-adapter.types.js";
import { TauriPlatformAdapter } from "./tauri-platform-adapter.js";
import { WebPlatformAdapter } from "./web-platform-adapter.js";

export * from "./platform-adapter.types.js";
export * from "./wake-lock.js";
export * from "./tauri-platform-adapter.js";
export * from "./web-platform-adapter.js";
export * from "./ws-client-transport.js";
export * from "./local-loopback-transport.js";

/**
 * Detects whether the frontend is running inside the Tauri v2 native container
 * (`__TAURI_INTERNALS__` in `window`) or in a standard Web / PWA browser.
 */
export function isTauriEnvironment(
  win: unknown = typeof window !== "undefined" ? window : undefined
): boolean {
  return (
    typeof win === "object" &&
    win !== null &&
    "__TAURI_INTERNALS__" in win
  );
}

let cachedAdapter: PlatformAdapter | null = null;

export function getPlatformAdapter(): PlatformAdapter {
  if (!cachedAdapter) {
    cachedAdapter = isTauriEnvironment()
      ? new TauriPlatformAdapter()
      : new WebPlatformAdapter();
  }
  return cachedAdapter;
}

export function setPlatformAdapterForTesting(adapter: PlatformAdapter | null): void {
  cachedAdapter = adapter;
}
