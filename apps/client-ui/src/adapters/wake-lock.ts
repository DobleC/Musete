import type { ReleaseWakeLockFn } from "./platform-adapter.types.js";

interface WakeLockSentinelLike {
  readonly released: boolean;
  release(): Promise<void>;
}

interface NavigatorWithWakeLock {
  readonly wakeLock?: {
    request(type: "screen"): Promise<WakeLockSentinelLike>;
  };
}

/**
 * Acquires a Screen Wake Lock and automatically re-acquires it when the tab/app
 * returns to the foreground (`visibilitychange -> visible`), preventing mobile
 * screens from dimming while players study their cards or speak Mus.
 */
export async function acquireScreenWakeLock(): Promise<ReleaseWakeLockFn> {
  if (typeof navigator === "undefined" || typeof document === "undefined") {
    return async () => {};
  }

  const nav = navigator as unknown as NavigatorWithWakeLock;
  if (!nav.wakeLock) {
    return async () => {};
  }

  let sentinel: WakeLockSentinelLike | null = null;
  let active = true;

  const tryAcquire = async (): Promise<void> => {
    if (!active || !nav.wakeLock) return;
    if (document.visibilityState !== "visible") return;
    if (sentinel && !sentinel.released) return;
    try {
      const acquired = await nav.wakeLock.request("screen");
      if (!active) {
        await acquired.release().catch(() => {});
        return;
      }
      sentinel = acquired;
    } catch {
      // Ignore if browser rejects WakeLock due to battery saver or permissions
    }
  };

  await tryAcquire();

  const handleVisibilityChange = (): void => {
    if (active && document.visibilityState === "visible") {
      void tryAcquire();
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);

  return async () => {
    active = false;
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // Ignore release errors
      }
    }
    sentinel = null;
  };
}
