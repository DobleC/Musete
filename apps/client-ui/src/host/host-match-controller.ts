import { applyGameAction, createMatch, type EngineDomainEvent, type GameAction, type MatchState, type RoomRulesConfig } from "@musete/mus-engine";
import { ROOM_INACTIVITY_TIMEOUT_MS, type ClientMessage, type LobbyState, type RoomClosedReason } from "@musete/shared-protocol";
import type { HostInboundEvent, PlatformAdapter } from "../adapters/platform-adapter.types.js";
import { LocalLoopbackTransport } from "../adapters/local-loopback-transport.js";
import { useUiPreferencesStore, type AnimationSpeed } from "../store/use-ui-preferences-store.js";
import { CpuTurnScheduler } from "./cpu-turn-scheduler.js";
import { scheduleHostBotTurns } from "./host-bot-coordinator.js";
import { executeHostLobbyCommand, parseInboundPeerMessage, prepareHostGameActionTransition } from "./host-lobby-commands.js";
import { bindActionToCallerSeat, createInitialLobbyState, hasAnyConnectedHuman } from "./host-lobby-manager.js";
import { HostOutboundMessenger } from "./host-outbound-messenger.js";
import { HostPeerRegistry, LOCAL_HOST_PEER_ID, normalizeRestoredLobbyConnections, type PeerTransitionResult } from "./host-peer-registry.js";
import { clearHostMatchSnapshot, saveHostMatchSnapshot, type HostMatchSnapshot, type SnapshotStorageBackend } from "./match-snapshot-storage.js";
import { RoomInactivityMonitor } from "./room-inactivity-monitor.js";

export { LOCAL_HOST_PEER_ID };
export const SIGNAL_INTERCEPT_WINDOW_MS = 5000;

export interface HostMatchControllerOptions {
  readonly adapter: PlatformAdapter;
  readonly roomName: string;
  readonly pin: string;
  readonly hostDisplayName: string;
  readonly initialRules?: Partial<RoomRulesConfig>;
  readonly fillWithBots?: boolean;
  readonly rngSeed?: number;
  readonly botThinkDelayMs?: number;
  readonly animationSpeed?: AnimationSpeed;
  readonly storage?: SnapshotStorageBackend | null;
  readonly restoreSnapshot?: HostMatchSnapshot | null;
  readonly inactivityTimeoutMs?: number | null;
  readonly onInactivityTimeout?: () => void;
}

export class HostMatchController {
  private lobby: LobbyState;
  private matchState: MatchState;
  private seq = 0;
  private signalEmittedAtMs = 0;
  private signalExpiryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly peers: HostPeerRegistry;
  private readonly loopbackTransport: LocalLoopbackTransport;
  private readonly messenger: HostOutboundMessenger;
  private readonly cpuScheduler: CpuTurnScheduler;
  private readonly inactivityMonitor: RoomInactivityMonitor;
  private readonly storage: SnapshotStorageBackend | null | undefined;
  private debugBotsPaused = false;
  private disposed = false;

  public constructor(private readonly options: HostMatchControllerOptions) {
    this.cpuScheduler = new CpuTurnScheduler(options.botThinkDelayMs);
    this.storage = options.storage;
    const timeoutMs = options.inactivityTimeoutMs === undefined ? ROOM_INACTIVITY_TIMEOUT_MS : options.inactivityTimeoutMs;

    if (options.restoreSnapshot) {
      const snap = options.restoreSnapshot;
      this.lobby = normalizeRestoredLobbyConnections(snap.lobby);
      this.matchState = snap.matchState;
      this.seq = snap.seq;
      this.peers = new HostPeerRegistry(snap.seatTokens, snap.lastProcessedSeqBySeat, this.lobby.hostSeat);
    } else {
      this.lobby = createInitialLobbyState({
        roomName: options.roomName,
        pin: options.pin,
        hostDisplayName: options.hostDisplayName,
        ...(options.initialRules ? { rules: options.initialRules } : {}),
        ...(options.fillWithBots !== undefined ? { fillWithBots: options.fillWithBots } : {}),
        animationSpeed: options.animationSpeed ?? useUiPreferencesStore.getState().animationSpeed,
      });
      this.matchState = createMatch({ config: this.lobby.rules, ...(options.rngSeed !== undefined ? { rngSeed: options.rngSeed } : {}) });
      this.peers = new HostPeerRegistry();
    }

    this.loopbackTransport = new LocalLoopbackTransport((msg) => void this.handleClientMessage(LOCAL_HOST_PEER_ID, msg));
    this.messenger = new HostOutboundMessenger(this.options.adapter, this.loopbackTransport, this.peers);
    this.inactivityMonitor = new RoomInactivityMonitor(timeoutMs, () => {
      void this.closeRoom("INACTIVITY_TIMEOUT");
      this.options.onInactivityTimeout?.();
    });
  }

  public getLocalLoopbackTransport(): LocalLoopbackTransport { return this.loopbackTransport; }
  public getLobbyState(): LobbyState { return this.lobby; }
  public getAuthoritativeMatchState(): MatchState { return this.matchState; }

  public isDebugBotsPaused(): boolean { return import.meta.env.VITE_MUSETE_DEBUG === "true" && this.debugBotsPaused; }
  public setDebugBotsPaused(paused: boolean): void {
    if (import.meta.env.VITE_MUSETE_DEBUG !== "true" || this.disposed) return;
    this.debugBotsPaused = paused;
    if (paused) this.cpuScheduler.cancel(); else this.scheduleBotTurnIfNeeded();
  }
  public applyDebugStateMutation(mutator: (state: MatchState) => { readonly state: MatchState; readonly events: readonly EngineDomainEvent[] } | null): boolean {
    if (import.meta.env.VITE_MUSETE_DEBUG !== "true" || this.disposed) return false;
    const out = mutator(this.matchState); if (!out) return false;
    this.cpuScheduler.cancel(); this.inactivityMonitor.recordActivity(); this.commitStateTransition(out.state, out.events); return true;
  }

  public connectLocalHostSession(): void {
    this.inactivityMonitor.recordActivity();
    void this.loopbackTransport.connect();
    this.messenger.sendWelcomeToPeer(LOCAL_HOST_PEER_ID, this.lobby.hostSeat, this.lobby, this.matchState);
    this.persistSnapshot();
    this.scheduleBotTurnIfNeeded();
  }

  public async closeRoom(reason: RoomClosedReason): Promise<void> {
    if (this.disposed) return;
    const message = reason === "INACTIVITY_TIMEOUT" ? "La sala se ha cerrado tras 10 minutos de inactividad." : "El anfitrión ha cerrado la sala.";
    if (reason === "INACTIVITY_TIMEOUT" || this.matchState.phase === "LOBBY") clearHostMatchSnapshot(this.storage);
    this.dispose();
    await this.messenger.broadcastToRemotePeersAsync({ type: "ROOM_CLOSED", reason, message });
  }

  public dispose(): void { this.disposed = true; this.clearSignalExpiryTimer(); this.inactivityMonitor.dispose(); this.cpuScheduler.dispose(); }
  private clearSignalExpiryTimer(): void { if (this.signalExpiryTimer !== null) { clearTimeout(this.signalExpiryTimer); this.signalExpiryTimer = null; } }

  public handleInboundEvent = (event: HostInboundEvent): void => {
    if (this.disposed) return;
    if (event.kind === "peerDisconnected") return this.handlePeerDisconnected(event.peerId);
    if (event.kind !== "peerMessage") return;
    const msg = parseInboundPeerMessage(event.peerId, event.rawJson, this.messenger);
    if (msg) void this.handleClientMessage(event.peerId, msg);
  };

  public async handleClientMessage(peerId: string, message: ClientMessage): Promise<void> {
    if (this.disposed) return;
    switch (message.type) {
      case "PING":
        this.messenger.sendToPeer(peerId, { type: "PONG", clientTimestamp: message.clientTimestamp, serverTimestamp: Date.now() });
        return;
      case "JOIN_ROOM":
        this.applyPeerTransition(peerId, this.peers.tryJoinRoom(peerId, this.lobby, message, this.matchState.phase !== "LOBBY"));
        return;
      case "RECONNECT_SESSION":
        this.applyPeerTransition(peerId, this.peers.tryReconnectSession(peerId, this.lobby, message));
        return;
      case "LEAVE_ROOM":
        this.handlePeerVoluntaryLeave(peerId);
        return;
      case "SELECT_SEAT":
        if (this.matchState.phase === "LOBBY") {
          const res = this.peers.trySelectSeat(peerId, this.lobby, message.targetSeat);
          if (res) this.applyPeerTransition(peerId, res);
        }
        return;
      case "UPDATE_ANIMATION_SPEED":
        if (this.peers.getSeatByPeer(peerId) === this.lobby.hostSeat) {
          this.inactivityMonitor.recordActivity();
          this.lobby = { ...this.lobby, animationSpeed: message.animationSpeed };
          this.messenger.broadcastLobbyUpdate(this.lobby);
          this.persistSnapshot();
        }
        return;
      case "CONFIGURE_BOT_SEAT":
      case "UPDATE_ROOM_RULES":
      case "SWAP_SEATS":
      case "KICK_PLAYER":
      case "RENAME_PLAYER":
        if (this.canExecuteLobbyCommand(peerId, message)) {
          const out = executeHostLobbyCommand({ lobby: this.lobby, matchState: this.matchState, peers: this.peers, messenger: this.messenger, message });
          if (out.changed) {
            this.inactivityMonitor.recordActivity();
            this.lobby = out.lobby;
            this.matchState = out.matchState;
            if (out.rulesUpdatedMidMatch) {
              this.seq += 1;
              this.messenger.syncPlayerViews(this.seq, this.matchState, []);
            }
            this.persistSnapshot();
            if (out.replacedWithBotMidMatch) this.scheduleBotTurnIfNeeded();
          }
        }
        return;
      case "GAME_ACTION":
        this.handleGameActionMessage(peerId, message.seq, message.action);
        return;
    }
  }

  private canExecuteLobbyCommand(peerId: string, message: ClientMessage): boolean {
    const callerSeat = this.peers.getSeatByPeer(peerId);
    if (message.type === "KICK_PLAYER") return callerSeat === this.lobby.hostSeat;
    if (this.matchState.phase !== "LOBBY") return false;
    return callerSeat === this.lobby.hostSeat || (message.type === "RENAME_PLAYER" && callerSeat === message.targetSeat);
  }

  private applyPeerTransition(peerId: string, result: PeerTransitionResult): void {
    if (!result.ok) {
      if (result.code === "KICKED_FROM_ROOM") return this.messenger.kickAndDisconnectPeer(peerId, result.message);
      this.messenger.rejectPeer(peerId, result.code, result.message, result.shouldDisconnectPeer === true);
      return;
    }
    this.inactivityMonitor.recordActivity();
    this.lobby = result.lobby;
    this.messenger.sendWelcomeToPeer(peerId, result.seat, this.lobby, this.matchState);
    this.messenger.broadcastLobbyUpdate(this.lobby, new Set([peerId]));
    this.persistSnapshot();
    if (this.matchState.phase === "DISCARD" || (this.matchState.phase !== "LOBBY" && !this.cpuScheduler.hasPending())) {
      this.scheduleBotTurnIfNeeded();
    }
  }

  private handlePeerVoluntaryLeave(peerId: string): void {
    const nextLobby = this.peers.leaveSeat(peerId, this.lobby, this.matchState.phase !== "LOBBY");
    this.messenger.disconnectPeer(peerId);
    if (!nextLobby) return;
    this.lobby = nextLobby;
    if (!hasAnyConnectedHuman(this.lobby)) this.cpuScheduler.cancel();
    this.messenger.broadcastLobbyUpdate(this.lobby);
    this.persistSnapshot();
  }

  private handlePeerDisconnected(peerId: string): void {
    const seat = this.peers.unbindPeer(peerId);
    if (seat === undefined) return;
    const occ = this.lobby.seats[seat];
    if (occ.kind === "HUMAN") {
      this.lobby = { ...this.lobby, seats: { ...this.lobby.seats, [seat]: { ...occ, connected: false } } };
    }
    if (!hasAnyConnectedHuman(this.lobby)) this.cpuScheduler.cancel();
    this.messenger.broadcastLobbyUpdate(this.lobby);
    this.persistSnapshot();
  }

  private handleGameActionMessage(peerId: string, seq: number, rawAction: GameAction): void {
    const callerSeat = this.peers.getSeatByPeer(peerId);
    if (callerSeat === undefined || seq <= this.peers.lastProcessedSeqBySeat[callerSeat]) return;

    if (rawAction.type === "INTERCEPT_SIGNAL" && this.options.botThinkDelayMs !== 0 && this.signalEmittedAtMs > 0 && Date.now() - this.signalEmittedAtMs > SIGNAL_INTERCEPT_WINDOW_MS) {
      this.messenger.rejectPeer(peerId, "NO_SIGNAL_TO_INTERCEPT", "La ventana para cazar la seña ya ha expirado.");
      return;
    }

    const prep = prepareHostGameActionTransition({ peerId, callerSeat, rawAction, lobby: this.lobby, matchState: this.matchState, fixedRngSeed: this.options.rngSeed, messenger: this.messenger });
    if (!prep.ok) return;
    this.lobby = prep.lobby;
    this.matchState = prep.matchState;

    const result = applyGameAction(this.matchState, bindActionToCallerSeat(rawAction, callerSeat));
    if (!result.ok) return this.messenger.rejectPeer(peerId, result.errorCode, result.message);

    this.inactivityMonitor.recordActivity();
    this.peers.lastProcessedSeqBySeat[callerSeat] = seq;
    this.commitStateTransition(result.state, result.events);
  }

  private updateSignalWindow(nextState: MatchState, events: readonly EngineDomainEvent[]): void {
    if (events.some((ev) => ev.type === "SIGNAL_EMITTED")) {
      this.signalEmittedAtMs = Date.now();
      this.clearSignalExpiryTimer();
      if (this.options.botThinkDelayMs !== 0) {
        this.signalExpiryTimer = setTimeout(() => {
          this.signalExpiryTimer = null;
          if (this.disposed || !this.matchState.lastSignal || this.matchState.lastSignal.interceptedBySeat !== null) return;
          this.matchState = { ...this.matchState, lastSignal: null };
          this.seq += 1;
          this.messenger.syncPlayerViews(this.seq, this.matchState, []);
        }, SIGNAL_INTERCEPT_WINDOW_MS);
      }
      return;
    }
    if (!nextState.lastSignal || nextState.lastSignal.interceptedBySeat !== null) {
      this.signalEmittedAtMs = 0;
      this.clearSignalExpiryTimer();
    }
  }

  private commitStateTransition(nextState: MatchState, events: readonly EngineDomainEvent[]): void {
    this.matchState = nextState;
    this.seq += 1;
    this.updateSignalWindow(nextState, events);
    this.messenger.syncPlayerViews(this.seq, this.matchState, events);
    this.persistSnapshot();
    this.scheduleBotTurnIfNeeded(events);
  }

  private scheduleBotTurnIfNeeded(recentEvents: readonly EngineDomainEvent[] = []): void {
    if (import.meta.env.VITE_MUSETE_DEBUG === "true" && this.debugBotsPaused) { this.cpuScheduler.cancel(); return; }
    scheduleHostBotTurns(
      {
        isDisposed: () => this.disposed,
        getLobby: () => this.lobby,
        getMatchState: () => this.matchState,
        getAnimationSpeed: () => this.options.animationSpeed ?? this.lobby.animationSpeed ?? useUiPreferencesStore.getState().animationSpeed,
        botThinkDelayMs: this.options.botThinkDelayMs,
        cpuScheduler: this.cpuScheduler,
        onCommitTransition: (nextState, events) => this.commitStateTransition(nextState, events),
      },
      recentEvents
    );
  }

  private persistSnapshot(): void {
    saveHostMatchSnapshot(
      { version: 1, savedAt: Date.now(), seq: this.seq, lobby: this.lobby, matchState: this.matchState, seatTokens: this.peers.seatTokens, lastProcessedSeqBySeat: this.peers.lastProcessedSeqBySeat },
      this.storage
    );
  }
}
