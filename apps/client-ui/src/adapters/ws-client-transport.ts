import {
  DEFAULT_LAN_RECONNECT_POLICY,
  ServerMessageSchema,
  computeReconnectDelayMs,
  type ClientMessage,
  type ConnectionStateListener,
  type NetworkTransport,
  type ReconnectPolicyConfig,
  type ServerMessage,
  type ServerMessageListener,
  type TransportConnectionState,
  type UnsubscribeFn,
} from "@musete/shared-protocol";
import {
  DEFAULT_CONNECT_TIMEOUT_MS,
  DEFAULT_HEARTBEAT_INTERVAL_MS,
  MAX_INITIAL_UNWELCOMED_ATTEMPTS,
  MAX_WELCOMED_OFFLINE_DURATION_MS,
  PENDING_ACTION_MAX_AGE_MS,
  attachBrowserWakeListeners,
  detachAndCloseSocket,
  detachBrowserWakeListeners,
  isTerminalSessionStopMessage,
  startPingWatchdog,
  type QueuedClientAction,
} from "./ws-client-keepalive.js";

export interface WsClientTransportOptions {
  readonly wsUrl: string;
  readonly pin: string;
  readonly displayName: string;
  readonly initialReconnectToken?: string;
  readonly reconnectPolicy?: ReconnectPolicyConfig;
  readonly connectTimeoutMs?: number;
  readonly heartbeatIntervalMs?: number;
  readonly onTokenReceived?: (token: string) => void;
  readonly onTokenInvalidated?: () => void;
}

/**
 * WebSocket client transport implementing `NetworkTransport`.
 * Maintains a 5s bidirectional PING/PONG heartbeat (keeping mobile Wi-Fi & ARP alive),
 * aborts hung TCP handshakes in 3.5s, prevents stale socket close races, and retries
 * continuously while seated in an active room or match.
 */
export class WsClientTransport implements NetworkTransport {
  public readonly kind = "lan-ws" as const;

  private state: TransportConnectionState = "DISCONNECTED";
  private socket: WebSocket | null = null;
  private reconnectToken: string | null;
  private hasWelcomed = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastServerRxAt = 0;
  private disconnectedSinceAt = 0;
  private socketOpenedAttemptAt = 0;
  private pendingOutbound: QueuedClientAction | null = null;
  private manualDisconnect = false;
  private readonly policy: ReconnectPolicyConfig;
  private readonly hasCustomPolicy: boolean;
  private readonly connectTimeoutMs: number;
  private readonly heartbeatIntervalMs: number;
  private readonly messageListeners = new Set<ServerMessageListener>();
  private readonly stateListeners = new Set<ConnectionStateListener>();
  private readonly wakeReconnectHandler: () => void;

  public constructor(private readonly options: WsClientTransportOptions) {
    this.reconnectToken = options.initialReconnectToken ?? null;
    this.policy = options.reconnectPolicy ?? DEFAULT_LAN_RECONNECT_POLICY;
    this.hasCustomPolicy = options.reconnectPolicy !== undefined;
    this.connectTimeoutMs = options.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    this.wakeReconnectHandler = () => {
      if (this.manualDisconnect || this.state === "CONNECTED") return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (this.socket && Date.now() - this.socketOpenedAttemptAt < 1000) return;
      this.triggerImmediateReconnect();
    };
  }

  public getState(): TransportConnectionState { return this.state; }
  public getReconnectToken(): string | null { return this.reconnectToken; }

  public async connect(): Promise<void> {
    this.manualDisconnect = false;
    this.reconnectAttempt = 0;
    attachBrowserWakeListeners(this.wakeReconnectHandler);
    await this.openSocket(false);
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.pendingOutbound = null;
    this.clearTimers();
    detachBrowserWakeListeners(this.wakeReconnectHandler);
    this.disposeCurrentSocket();
    this.setState("DISCONNECTED");
  }

  public async send(message: ClientMessage): Promise<void> {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
      return;
    }
    if (!this.manualDisconnect && (message.type === "GAME_ACTION" || message.type === "SELECT_SEAT")) {
      this.pendingOutbound = { message, queuedAt: Date.now() };
      if (!this.socket || Date.now() - this.socketOpenedAttemptAt >= 1200) {
        this.triggerImmediateReconnect();
      }
      return;
    }
    if (!this.manualDisconnect) this.triggerImmediateReconnect();
    throw new Error("Sin conexión con la mesa local. Reintentando reconectar...");
  }

  public onMessage(listener: ServerMessageListener): UnsubscribeFn {
    this.messageListeners.add(listener);
    return () => { this.messageListeners.delete(listener); };
  }

  public onStateChange(listener: ConnectionStateListener): UnsubscribeFn {
    this.stateListeners.add(listener);
    return () => { this.stateListeners.delete(listener); };
  }

  private triggerImmediateReconnect(): void {
    this.clearReconnectTimer();
    this.reconnectAttempt = 0;
    void this.openSocket(this.hasWelcomed || this.reconnectToken !== null);
  }

  private disposeCurrentSocket(): void {
    this.clearConnectTimeout();
    this.stopHeartbeat();
    const prev = this.socket;
    this.socket = null;
    detachAndCloseSocket(prev);
  }

  private async openSocket(isReconnect: boolean): Promise<void> {
    this.clearReconnectTimer();
    this.disposeCurrentSocket();
    this.setState(isReconnect ? "RECONNECTING" : "CONNECTING");
    this.socketOpenedAttemptAt = Date.now();

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = (): void => {
        if (!settled) { settled = true; resolve(); }
      };

      let ws: WebSocket;
      try {
        ws = new WebSocket(this.options.wsUrl);
      } catch {
        finish();
        if (!this.manualDisconnect) this.scheduleReconnect();
        return;
      }
      this.socket = ws;

      this.connectTimeoutTimer = setTimeout(() => {
        if (this.socket !== ws || ws.readyState === WebSocket.OPEN) return;
        this.disposeCurrentSocket();
        finish();
        if (!this.manualDisconnect) this.scheduleReconnect();
      }, this.connectTimeoutMs);

      ws.onopen = () => {
        if (this.socket !== ws) return;
        this.clearConnectTimeout();
        this.reconnectAttempt = 0;
        this.disconnectedSinceAt = 0;
        this.lastServerRxAt = Date.now();
        this.setState("CONNECTED");
        this.stopHeartbeat();
        this.heartbeatTimer = startPingWatchdog({
          ws,
          intervalMs: this.heartbeatIntervalMs,
          isCurrentSocket: (cand) => this.socket === cand,
          getLastRxAt: () => this.lastServerRxAt,
          onStaleOrSendError: () => {
            this.disposeCurrentSocket();
            if (!this.manualDisconnect) this.scheduleReconnect();
          },
        });

        const handshake: ClientMessage = this.reconnectToken
          ? { type: "RECONNECT_SESSION", pin: this.options.pin, reconnectToken: this.reconnectToken }
          : { type: "JOIN_ROOM", pin: this.options.pin, displayName: this.options.displayName };
        ws.send(JSON.stringify(handshake));
        finish();
      };

      ws.onmessage = (ev: MessageEvent) => {
        if (this.socket !== ws || typeof ev.data !== "string") return;
        this.lastServerRxAt = Date.now();
        this.handleRawFrame(ev.data);
      };

      ws.onerror = () => { if (this.socket === ws) finish(); };

      ws.onclose = () => {
        if (this.socket !== ws) return;
        this.clearConnectTimeout();
        this.stopHeartbeat();
        this.socket = null;
        finish();
        if (!this.manualDisconnect) this.scheduleReconnect();
      };
    });
  }

  private handleRawFrame(rawJson: string): void {
    let parsedJson: unknown;
    try { parsedJson = JSON.parse(rawJson); } catch { return; }
    const validated = ServerMessageSchema.safeParse(parsedJson);
    if (!validated.success) return;

    const msg: ServerMessage = validated.data;
    if (msg.type === "ACTION_REJECTED" && msg.code === "INVALID_RECONNECT_TOKEN" && this.reconnectToken !== null) {
      this.reconnectToken = null;
      this.options.onTokenInvalidated?.();
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: "JOIN_ROOM", pin: this.options.pin, displayName: this.options.displayName }));
      }
      return;
    }

    if (isTerminalSessionStopMessage(msg, this.hasWelcomed)) {
      this.manualDisconnect = true;
      this.reconnectToken = null;
      this.pendingOutbound = null;
      this.options.onTokenInvalidated?.();
      this.clearTimers();
      detachBrowserWakeListeners(this.wakeReconnectHandler);
      for (const listener of this.messageListeners) listener(msg);
      this.disposeCurrentSocket();
      this.setState("DISCONNECTED");
      return;
    }

    if (msg.type === "WELCOME_SESSION") {
      this.hasWelcomed = true;
      this.reconnectToken = msg.reconnectToken;
      this.options.onTokenReceived?.(msg.reconnectToken);
    }

    for (const listener of this.messageListeners) listener(msg);

    if (msg.type === "WELCOME_SESSION" && this.pendingOutbound && this.socket?.readyState === WebSocket.OPEN) {
      const queued = this.pendingOutbound;
      this.pendingOutbound = null;
      if (Date.now() - queued.queuedAt <= PENDING_ACTION_MAX_AGE_MS) {
        this.socket.send(JSON.stringify(queued.message));
      }
    }
  }

  private scheduleReconnect(): void {
    const now = Date.now();
    if (this.disconnectedSinceAt === 0) {
      this.disconnectedSinceAt = now;
    }
    const offlineTooLong =
      !this.hasCustomPolicy &&
      this.hasWelcomed &&
      now - this.disconnectedSinceAt > MAX_WELCOMED_OFFLINE_DURATION_MS;

    const maxAllowed = this.hasCustomPolicy
      ? this.policy.maxAttempts
      : this.hasWelcomed
        ? Number.POSITIVE_INFINITY
        : MAX_INITIAL_UNWELCOMED_ATTEMPTS;

    if (offlineTooLong || this.reconnectAttempt >= maxAllowed) {
      this.manualDisconnect = true;
      this.clearTimers();
      detachBrowserWakeListeners(this.wakeReconnectHandler);
      this.setState("DISCONNECTED");
      return;
    }
    this.setState("RECONNECTING");
    const delay = computeReconnectDelayMs(this.reconnectAttempt, this.policy);
    this.reconnectAttempt += 1;
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (!this.manualDisconnect) void this.openSocket(true);
    }, delay);
  }

  private clearTimers(): void {
    this.clearReconnectTimer();
    this.clearConnectTimeout();
    this.stopHeartbeat();
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
  }

  private clearConnectTimeout(): void {
    if (this.connectTimeoutTimer !== null) { clearTimeout(this.connectTimeoutTimer); this.connectTimeoutTimer = null; }
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) { clearInterval(this.heartbeatTimer); this.heartbeatTimer = null; }
  }

  private setState(next: TransportConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    for (const listener of this.stateListeners) listener(next);
  }
}
