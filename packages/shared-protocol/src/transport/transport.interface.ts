import type { ClientMessage } from "../schemas/client-messages.schema.js";
import type { ServerMessage } from "../schemas/server-messages.schema.js";

export type TransportConnectionState =
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "RECONNECTING";

export type ServerMessageListener = (message: ServerMessage) => void;
export type ConnectionStateListener = (state: TransportConnectionState) => void;
export type UnsubscribeFn = () => void;

/**
 * Abstract transport contract decoupled from underlying medium
 * (LAN WebSocket, Local Bot Loopback, or future Phase 6 BLE Mesh).
 */
export interface NetworkTransport {
  readonly kind: "lan-ws" | "local-loopback" | "ble-p2p";
  getState(): TransportConnectionState;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  send(message: ClientMessage): Promise<void>;
  onMessage(listener: ServerMessageListener): UnsubscribeFn;
  onStateChange(listener: ConnectionStateListener): UnsubscribeFn;
}
