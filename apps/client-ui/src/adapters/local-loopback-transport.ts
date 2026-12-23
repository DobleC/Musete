import {
  ServerMessageSchema,
  type ClientMessage,
  type ConnectionStateListener,
  type NetworkTransport,
  type ServerMessage,
  type ServerMessageListener,
  type TransportConnectionState,
  type UnsubscribeFn,
} from "@musete/shared-protocol";

export type LoopbackClientHandler = (message: ClientMessage) => void;

/**
 * In-memory `NetworkTransport` used by the Host player (Seat 0) or in Solo Mode
 * against local heuristic Bots so that the UI store consumes the exact same
 * `NetworkTransport` contract whether connected over LAN WebSockets or locally.
 */
export class LocalLoopbackTransport implements NetworkTransport {
  public readonly kind = "local-loopback" as const;

  private state: TransportConnectionState = "DISCONNECTED";
  private readonly messageListeners = new Set<ServerMessageListener>();
  private readonly stateListeners = new Set<ConnectionStateListener>();

  public constructor(private readonly onClientSend: LoopbackClientHandler) {}

  public getState(): TransportConnectionState {
    return this.state;
  }

  public async connect(): Promise<void> {
    this.setState("CONNECTED");
  }

  public async disconnect(): Promise<void> {
    this.setState("DISCONNECTED");
  }

  public async send(message: ClientMessage): Promise<void> {
    if (this.state !== "CONNECTED") {
      throw new Error("LocalLoopbackTransport is not connected");
    }
    this.onClientSend(message);
  }

  /**
   * Called by `HostMatchController` to push a validated `ServerMessage` to the local UI.
   */
  public deliverFromHost(message: ServerMessage): void {
    const validated = ServerMessageSchema.parse(message);
    for (const listener of this.messageListeners) {
      listener(validated);
    }
  }

  public onMessage(listener: ServerMessageListener): UnsubscribeFn {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  public onStateChange(listener: ConnectionStateListener): UnsubscribeFn {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private setState(next: TransportConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    for (const listener of this.stateListeners) {
      listener(next);
    }
  }
}
