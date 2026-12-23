import { createMusDeck } from "@musete/mus-engine";

const REGLEMENTARY_CARD_KEYS: readonly string[] = [
  "reverso",
  ...createMusDeck().map((card) => card.id),
];

export const REGLEMENTARY_CARD_ASSET_PATHS: readonly string[] =
  REGLEMENTARY_CARD_KEYS.map((key) => `/cards/${key}.svg`);

/**
 * Module-level singleton bitmap cache so Chromium/WebView2 never garbage-collects
 * decoded SVG textures between hands or right before mounting HandShowdownModal (BUG-010).
 */
const retainedCardBitmaps = new Map<string, HTMLImageElement>();
const decodedAssetKeys = new Set<string>();
let inFlightPreload: Promise<void> | null = null;

function normalizeCardAssetKey(cardIdOrReverso: string): string {
  let clean = cardIdOrReverso.trim();
  if (clean.startsWith("/cards/")) {
    clean = clean.slice("/cards/".length);
  } else if (clean.startsWith("cards/")) {
    clean = clean.slice("cards/".length);
  }
  if (clean.endsWith(".svg")) {
    clean = clean.slice(0, -4);
  }
  return clean;
}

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
      img.src = `/cards/${key}.svg`;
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
      // Ignore decode rejections in offline tests or synthetic DOMs
    }
  }

  decodedAssetKeys.add(key);
}

export function preloadAllCardAssets(): Promise<void> {
  if (inFlightPreload) return inFlightPreload;

  inFlightPreload = Promise.all(
    REGLEMENTARY_CARD_KEYS.map((key) => decodeSingleCardAsset(key))
  ).then(() => undefined);

  return inFlightPreload;
}

export function isCardAssetDecoded(cardIdOrReverso: string): boolean {
  return decodedAssetKeys.has(normalizeCardAssetKey(cardIdOrReverso));
}

export function getRetainedCardAssetCount(): number {
  return retainedCardBitmaps.size;
}
