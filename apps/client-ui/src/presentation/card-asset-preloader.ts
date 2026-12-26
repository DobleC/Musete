import { createMusDeck } from "@musete/mus-engine";

const VITE_ENV = (
  typeof import.meta !== "undefined"
    ? (import.meta as unknown as { readonly env?: { readonly BASE_URL?: string } }).env
    : undefined
);

const RAW_BASE_URL: string =
  typeof VITE_ENV?.BASE_URL === "string" && VITE_ENV.BASE_URL.length > 0
    ? VITE_ENV.BASE_URL
    : "/";

const NORMALIZED_BASE_URL: string = RAW_BASE_URL.endsWith("/")
  ? RAW_BASE_URL
  : `${RAW_BASE_URL}/`;

export function resolvePublicAssetUrl(assetPath: string): string {
  const clean = assetPath.startsWith("/") ? assetPath.slice(1) : assetPath;
  return `${NORMALIZED_BASE_URL}${clean}`;
}

const REGLEMENTARY_CARD_KEYS: readonly string[] = [
  "reverso",
  ...createMusDeck().map((card) => card.id),
];

const PRELOAD_CONCURRENCY = 6;

function isSyntheticTestDom(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.userAgent === "string" &&
    /jsdom|happy-dom/i.test(navigator.userAgent)
  );
}

function normalizeCardAssetKey(cardIdOrReverso: string): string {
  let clean = cardIdOrReverso.trim();
  const cardsMarker = "/cards/";
  const markerIdx = clean.lastIndexOf(cardsMarker);
  if (markerIdx >= 0) {
    clean = clean.slice(markerIdx + cardsMarker.length);
  } else if (clean.startsWith("cards/")) {
    clean = clean.slice("cards/".length);
  }
  if (clean.endsWith(".svg")) {
    clean = clean.slice(0, -4);
  }
  return clean;
}

export function resolveCardAssetUrl(cardIdOrReverso: string): string {
  const key = normalizeCardAssetKey(cardIdOrReverso);
  return resolvePublicAssetUrl(`cards/${key}.svg`);
}

export const REGLEMENTARY_CARD_ASSET_PATHS: readonly string[] =
  REGLEMENTARY_CARD_KEYS.map((key) => resolveCardAssetUrl(key));

/**
 * Module-level singleton bitmap cache so Chromium/WebView2 never garbage-collects
 * decoded SVG textures between hands or right before mounting HandShowdownModal (BUG-010).
 */
const retainedCardBitmaps = new Map<string, HTMLImageElement>();
const decodedAssetKeys = new Set<string>();
let inFlightPreload: Promise<void> | null = null;

async function decodeSingleCardAsset(key: string): Promise<void> {
  if (decodedAssetKeys.has(key)) return;

  const ImageCtor =
    typeof window !== "undefined" && typeof window.Image === "function"
      ? window.Image
      : undefined;

  if (!ImageCtor) {
    decodedAssetKeys.add(key);
    return;
  }

  let img = retainedCardBitmaps.get(key);
  if (!img) {
    try {
      img = new ImageCtor();
      img.decoding = "async";
      img.src = resolveCardAssetUrl(key);
      retainedCardBitmaps.set(key, img);
    } catch {
      decodedAssetKeys.add(key);
      return;
    }
  }

  if (typeof img.decode === "function") {
    try {
      await img.decode();
    } catch {
      if (!isSyntheticTestDom() && (!img.complete || img.naturalWidth === 0)) {
        retainedCardBitmaps.delete(key);
        return;
      }
    }
  }

  decodedAssetKeys.add(key);
}

export function preloadAllCardAssets(): Promise<void> {
  if (decodedAssetKeys.size >= REGLEMENTARY_CARD_KEYS.length) {
    return Promise.resolve();
  }
  if (inFlightPreload) return inFlightPreload;

  const pendingKeys = REGLEMENTARY_CARD_KEYS.filter(
    (key) => !decodedAssetKeys.has(key)
  );
  let cursor = 0;

  const worker = async (): Promise<void> => {
    while (cursor < pendingKeys.length) {
      const nextKey = pendingKeys[cursor];
      cursor += 1;
      if (nextKey !== undefined) {
        await decodeSingleCardAsset(nextKey);
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(PRELOAD_CONCURRENCY, pendingKeys.length) },
    () => worker()
  );

  inFlightPreload = Promise.all(workers)
    .then(() => undefined)
    .finally(() => {
      if (decodedAssetKeys.size < REGLEMENTARY_CARD_KEYS.length) {
        inFlightPreload = null;
      }
    });

  return inFlightPreload;
}

export function isCardAssetDecoded(cardIdOrReverso: string): boolean {
  return decodedAssetKeys.has(normalizeCardAssetKey(cardIdOrReverso));
}

export function getRetainedCardAssetCount(): number {
  return retainedCardBitmaps.size;
}
