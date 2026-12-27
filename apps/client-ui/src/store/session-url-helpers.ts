import { formatRoomPin, ROOM_INACTIVITY_TIMEOUT_MS } from "@musete/shared-protocol";
import { getPlatformAdapter, type DiscoveredLanRoom } from "../adapters/index.js";
import { normalizeBasePlayerName, normalizeRoomName } from "../host/host-lobby-names.js";

const RECONNECT_TOKEN_PREFIX = "musete:guest-reconnect-token:";
const DISPLAY_NAME_KEY = "musete:player-display-name";
const ROOM_NAME_KEY = "musete:room-name";
const SAFE_HOST_PORT_REGEX = /^(?:\[[0-9a-fA-F:]+\]|[a-zA-Z0-9.-]+)(?::\d{1,5})?$/;
const PRIVATE_IPV4_HOST_REGEX =
  /^(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.0\.0\.1)$/;

export function generateCryptoRoomPin(): string {
  const buf = new Uint32Array(1);
  const limit = 0x100000000 - (0x100000000 % 9000);
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    const val = buf[0]!;
    if (val < limit) {
      return formatRoomPin(1000 + (val % 9000));
    }
  }
}

export interface UrlRoomParams {
  readonly pin: string;
  readonly wsUrl: string;
  readonly hostAddress: string;
}

export interface HostedLanHealthInfo {
  readonly roomName: string;
  readonly wsUrl: string;
}

interface StoredGuestTokenRecord {
  readonly token: string;
  readonly savedAt: number;
}

export function parseQrRoomParamsFromLocation(
  loc: Pick<Location, "search" | "host" | "protocol"> | null = typeof window !== "undefined"
    ? window.location
    : null
): UrlRoomParams | null {
  if (!loc) return null;
  const params = new URLSearchParams(loc.search);
  const pin = params.get("pin")?.trim();
  if (!pin || !/^\d{4}$/.test(pin)) return null;

  const customHost = params.get("host")?.trim();
  if (customHost && !SAFE_HOST_PORT_REGEX.test(customHost)) return null;
  const hostAddress = customHost && customHost.length > 0 ? customHost : loc.host;
  if (!hostAddress || !SAFE_HOST_PORT_REGEX.test(hostAddress)) return null;

  const wsProto = loc.protocol === "https:" ? "wss:" : "ws:";
  return {
    pin,
    hostAddress,
    wsUrl: `${wsProto}//${hostAddress}/ws`,
  };
}

export function resolveQrWebGuestParams(
  loc: Pick<Location, "search" | "host" | "protocol"> | null = typeof window !== "undefined"
    ? window.location
    : null
): UrlRoomParams | null {
  if (getPlatformAdapter().canHostLanServer()) return null;
  return parseQrRoomParamsFromLocation(loc);
}

export function isPotentialLanHostHttpOrigin(
  loc: Pick<Location, "protocol" | "hostname" | "port" | "host"> | null = typeof window !== "undefined"
    ? window.location
    : null
): boolean {
  if (!loc || getPlatformAdapter().canHostLanServer()) return false;
  if (loc.protocol !== "http:") return false;
  if (loc.hostname === "tauri.localhost" || !SAFE_HOST_PORT_REGEX.test(loc.host)) return false;
  return (
    loc.port === "6498" ||
    PRIVATE_IPV4_HOST_REGEX.test(loc.hostname) ||
    loc.hostname.endsWith(".local")
  );
}

export async function probeSameOriginLanHostRoom(
  loc: Pick<Location, "protocol" | "hostname" | "port" | "host"> | null = typeof window !== "undefined"
    ? window.location
    : null
): Promise<HostedLanHealthInfo | null> {
  if (!loc || !isPotentialLanHostHttpOrigin(loc) || typeof fetch !== "function") {
    return null;
  }
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 1200) : null;
  try {
    const resp = await fetch("/api/health", {
      cache: "no-store",
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!resp.ok) return null;
    const raw: unknown = await resp.json();
    if (
      typeof raw === "object" &&
      raw !== null &&
      (raw as { app?: unknown }).app === "Musete"
    ) {
      const name =
        typeof (raw as { roomName?: unknown }).roomName === "string"
          ? ((raw as { roomName: string }).roomName || "Musete")
          : "Musete";
      return { roomName: name, wsUrl: `ws://${loc.host}/ws` };
    }
    return null;
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export function mergeDiscoveredLanRooms(
  current: readonly DiscoveredLanRoom[],
  incoming: DiscoveredLanRoom
): DiscoveredLanRoom[] {
  const incomingKey =
    incoming.addresses[0] && incoming.port > 0
      ? `${incoming.addresses[0]}:${incoming.port}`
      : null;

  if (incoming.removed) {
    return current.filter((r) => {
      if (r.fullname === incoming.fullname) return false;
      const rKey = r.addresses[0] && r.port > 0 ? `${r.addresses[0]}:${r.port}` : null;
      return !(incomingKey && rKey === incomingKey);
    });
  }

  let matched = false;
  const updated = current.map((existing) => {
    const existingKey =
      existing.addresses[0] && existing.port > 0
        ? `${existing.addresses[0]}:${existing.port}`
        : null;
    const isSameRoom =
      existing.fullname === incoming.fullname ||
      (incomingKey !== null && existingKey === incomingKey);
    if (!isSameRoom) return existing;
    matched = true;
    const effectivePin = incoming.pin.length === 4 ? incoming.pin : existing.pin;
    const effectiveFullname =
      incoming.pin.length === 4 ? incoming.fullname : existing.fullname;
    return {
      ...existing,
      ...incoming,
      fullname: effectiveFullname,
      pin: effectivePin,
      removed: false,
    };
  });

  return matched ? updated : [...updated, { ...incoming, removed: false }];
}

export function buildWsUrlFromHostInput(rawHost: string, defaultPort = 6498): string {
  const cleaned = rawHost
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^wss?:\/\//i, "")
    .replace(/\/.*$/, "");

  const hasPort = /:\d+$/.test(cleaned);
  const hostWithPort = hasPort ? cleaned : `${cleaned}:${defaultPort}`;
  return `ws://${hostWithPort}/ws`;
}

export function buildHttpInviteUrlFromWsUrl(wsUrl: string, pin: string): string {
  const httpBase = wsUrl
    .trim()
    .replace(/^wss:\/\//i, "https://")
    .replace(/^ws:\/\//i, "http://")
    .replace(/\/ws\/?$/i, "")
    .replace(/\/+$/, "");
  return `${httpBase}/?pin=${pin}`;
}

export function getSavedDisplayName(): string {
  if (typeof localStorage === "undefined") return "";
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveDisplayName(name: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const clean = name.trim().length > 0 ? normalizeBasePlayerName(name) : "";
    localStorage.setItem(DISPLAY_NAME_KEY, clean);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedRoomName(): string {
  if (typeof localStorage === "undefined") return "";
  try {
    return localStorage.getItem(ROOM_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveRoomName(name: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const clean = name.trim().length > 0 ? normalizeRoomName(name) : "";
    localStorage.setItem(ROOM_NAME_KEY, clean);
  } catch {
    // Ignore storage errors
  }
}

function parseStoredToken(raw: string, nowMs: number, maxAgeMs: number): string | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "token" in parsed &&
      "savedAt" in parsed &&
      typeof (parsed as StoredGuestTokenRecord).token === "string" &&
      typeof (parsed as StoredGuestTokenRecord).savedAt === "number"
    ) {
      const rec = parsed as StoredGuestTokenRecord;
      if (maxAgeMs > 0 && nowMs - rec.savedAt > maxAgeMs) return null;
      return rec.token;
    }
  } catch {
    // Plain string legacy token
  }
  return raw.trim().length > 0 ? raw : null;
}

export function getSavedGuestReconnectToken(
  pin: string,
  nowMs: number = Date.now(),
  maxAgeMs: number = ROOM_INACTIVITY_TIMEOUT_MS
): string | undefined {
  if (typeof localStorage === "undefined") return undefined;
  const key = `${RECONNECT_TOKEN_PREFIX}${pin}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    const valid = parseStoredToken(raw, nowMs, maxAgeMs);
    if (!valid) {
      localStorage.removeItem(key);
      return undefined;
    }
    return valid;
  } catch {
    return undefined;
  }
}

export function saveGuestReconnectToken(pin: string, token: string, nowMs: number = Date.now()): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(`${RECONNECT_TOKEN_PREFIX}${pin}`, JSON.stringify({ token, savedAt: nowMs }));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedGuestReconnectToken(pin: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(`${RECONNECT_TOKEN_PREFIX}${pin}`);
  } catch {
    // Ignore storage errors
  }
}

export function purgeStaleOrOtherRoomGuestTokens(
  keepPin?: string,
  nowMs: number = Date.now(),
  maxAgeMs: number = ROOM_INACTIVITY_TIMEOUT_MS
): void {
  if (typeof localStorage === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(RECONNECT_TOKEN_PREFIX)) continue;
      const keyPin = key.slice(RECONNECT_TOKEN_PREFIX.length);
      if (keepPin !== undefined && keyPin !== keepPin) {
        keysToRemove.push(key);
        continue;
      }
      const raw = localStorage.getItem(key);
      if (!raw || !parseStoredToken(raw, nowMs, maxAgeMs)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage iteration errors
  }
}
