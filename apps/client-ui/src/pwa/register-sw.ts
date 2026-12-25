import { isTauriEnvironment } from "../adapters/index.js";

export interface ServiceWorkerRegistrationLike {
  unregister: () => Promise<boolean>;
}

export interface ServiceWorkerContainerLike {
  register: (
    scriptUrl: string,
    options?: { scope?: string; updateViaCache?: "all" | "imports" | "none" }
  ) => Promise<unknown>;
  getRegistrations?: () => Promise<readonly ServiceWorkerRegistrationLike[]>;
}

export interface BrowserLocationLike {
  readonly protocol?: string;
  readonly hostname?: string;
}

/**
 * Returns true when running inside a Tauri native WebView (`tauri.localhost`,
 * `tauri://`, or `window.__TAURI_INTERNALS__`), where assets are already
 * embedded in the executable and WebView2 Service Worker `fetch()` breaks
 * custom-protocol loading.
 */
export function isNativeWebViewContext(
  win: unknown = typeof window !== "undefined" ? window : undefined,
  loc: BrowserLocationLike | null = typeof location !== "undefined" ? location : null
): boolean {
  if (isTauriEnvironment(win)) return true;
  if (!loc) return false;
  return (
    loc.hostname === "tauri.localhost" ||
    loc.protocol === "tauri:" ||
    loc.protocol === "asset:"
  );
}

/**
 * Registers the Musete Offline Service Worker (`sw.js`) ONLY in standard Web/PWA
 * browsers. Inside Tauri native WebViews, actively unregisters any stale SW.
 */
export async function registerPwaServiceWorker(
  swContainer?: ServiceWorkerContainerLike | null,
  options?: { win?: unknown; loc?: BrowserLocationLike | null }
): Promise<boolean> {
  const container =
    swContainer !== undefined
      ? swContainer
      : typeof navigator !== "undefined" && "serviceWorker" in navigator
        ? (navigator.serviceWorker as ServiceWorkerContainerLike)
        : null;

  if (!container) {
    return false;
  }

  const nativeContext =
    options !== undefined
      ? isNativeWebViewContext(options.win, options.loc ?? null)
      : swContainer === undefined && isNativeWebViewContext();

  if (nativeContext) {
    try {
      if (typeof container.getRegistrations === "function") {
        const regs = await container.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
    } catch {
      // Ignore cleanup errors
    }
    return false;
  }

  const viteEnv =
    typeof import.meta !== "undefined"
      ? (import.meta as unknown as { readonly env?: { readonly BASE_URL?: string } }).env
      : undefined;
  const rawBaseUrl =
    typeof viteEnv?.BASE_URL === "string" && viteEnv.BASE_URL.length > 0
      ? viteEnv.BASE_URL
      : "/";
  const baseScope = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

  try {
    await container.register(`${baseScope}sw.js`, {
      scope: baseScope,
      updateViaCache: "none",
    });
    return true;
  } catch {
    return false;
  }
}
