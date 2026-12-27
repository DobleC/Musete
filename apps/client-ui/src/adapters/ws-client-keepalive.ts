import { ROOM_INACTIVITY_TIMEOUT_MS, type ClientMessage, type ServerMessage } from "@musete/shared-protocol";

export const DEFAULT_CONNECT_TIMEOUT_MS = 3500;
export const DEFAULT_HEARTBEAT_INTERVAL_MS = 5000;
export const HEARTBEAT_STALE_TIMEOUT_MS = 14000;
export const PENDING_ACTION_MAX_AGE_MS = 6000;
export const MAX_INITIAL_UNWELCOMED_ATTEMPTS = 4;
export const MAX_WELCOMED_OFFLINE_DURATION_MS = ROOM_INACTIVITY_TIMEOUT_MS + 60_000;

export interface QueuedClientAction {
  readonly message: ClientMessage;
  readonly queuedAt: number;
}

export function detachAndCloseSocket(prev: WebSocket | null): void {
  if (!prev) return;
  prev.onopen = null;
  prev.onmessage = null;
  prev.onerror = null;
  prev.onclose = null;
  try {
    prev.close();
  } catch {
    // Ignore close errors on half-open or already closed sockets
  }
}

export function attachBrowserWakeListeners(handler: () => void): void {
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handler);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("online", handler);
    window.addEventListener("focus", handler);
  }
}

export function detachBrowserWakeListeners(handler: () => void): void {
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", handler);
  }
  if (typeof window !== "undefined") {
    window.removeEventListener("online", handler);
    window.removeEventListener("focus", handler);
  }
}

export function isTerminalSessionStopMessage(
  msg: ServerMessage,
  hasWelcomed: boolean
): boolean {
  if (msg.type === "KICKED_FROM_ROOM" || msg.type === "ROOM_CLOSED") {
    return true;
  }
  if (msg.type === "ACTION_REJECTED") {
    if (msg.code === "INVALID_PIN" || msg.code === "KICKED_FROM_ROOM") return true;
    if (!hasWelcomed && msg.code === "ROOM_FULL") return true;
  }
  return false;
}

export function startPingWatchdog(params: {
  readonly ws: WebSocket;
  readonly intervalMs: number;
  readonly isCurrentSocket: (candidate: WebSocket) => boolean;
  readonly getLastRxAt: () => number;
  readonly onStaleOrSendError: () => void;
}): ReturnType<typeof setInterval> {
  return setInterval(() => {
    if (!params.isCurrentSocket(params.ws) || params.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    if (Date.now() - params.getLastRxAt() > HEARTBEAT_STALE_TIMEOUT_MS) {
      params.onStaleOrSendError();
      return;
    }
    try {
      const ping: ClientMessage = { type: "PING", clientTimestamp: Date.now() };
      params.ws.send(JSON.stringify(ping));
    } catch {
      params.onStaleOrSendError();
    }
  }, params.intervalMs);
}
