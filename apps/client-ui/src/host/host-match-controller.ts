import { applyGameAction, createMatch, generateCryptoSeed, type EngineDomainEvent, type GameAction, type MatchState, type RoomRulesConfig } from "@musete/mus-engine";
import { ClientMessageSchema, ROOM_INACTIVITY_TIMEOUT_MS, type ClientMessage, type LobbyState, type RoomClosedReason } from "@musete/shared-protocol";
import type { HostInboundEvent, PlatformAdapter } from "../adapters/platform-adapter.types.js";
import { LocalLoopbackTransport } from "../adapters/local-loopback-transport.js";
import { useUiPreferencesStore, type AnimationSpeed } from "../store/use-ui-preferences-store.js";
import { CpuTurnScheduler } from "./cpu-turn-scheduler.js";
import { scheduleHostBotTurns } from "./host-bot-coordinator.js";
import { executeHostLobbyCommand } from "./host-lobby-commands.js";
import { autoFillEmptySeatsWithCpus, bindActionToCallerSeat, canHostStartMatch, createInitialLobbyState, hasAnyConnectedHuman, isSingleHumanWithThreeCpus } from "./host-lobby-manager.js";
import { HostOutboundMessenger } from "./host-outbound-messenger.js";
import { HostPeerRegistry, LOCAL_HOST_PEER_ID, normalizeRestoredLobbyConnections, type PeerTransitionResult } from "./host-peer-registry.js";
import { clearHostMatchSnapshot, saveHostMatchSnapshot, type HostMatchSnapshot, type SnapshotStorageBackend } from "./match-snapshot-storage.js";
import { RoomInactivityMonitor } from "./room-inactivity-monitor.js";

export { LOCAL_HOST_PEER_ID };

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
  private readonly peers: HostPeerRegistry;
  private readonly loopbackTransport: LocalLoopbackTransport;
  private readonly messenger: HostOutboundMessenger;
  private readonly cpuScheduler: CpuTurnScheduler;
  private readonly inactivityMonitor: RoomInactivityMonitor;
  private readonly storage: SnapshotStorageBackend | null | undefined;
  private disposed = false;

  public constructor(private readonly options: HostMatchControllerOptions) {
    this.cpuScheduler = new CpuTurnScheduler(options.botThinkDelayMs);
    this.storage = options.storage;
    const timeoutMs =
      options.inactivityTimeoutMs === undefined
        ? ROOM_INACTIVITY_TIMEOUT_MS
        : options.inactivityTimeoutMs;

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
        animationSpeed:
          options.animationSpeed ?? useUiPreferencesStore.getState().animationSpeed,
      });
      this.matchState = createMatch({ config: this.lobby.rules, ...(options.rngSeed !== undefined ? { rngSeed: options.rngSeed } : {}) });
      this.peers = new HostPeerRegistry();
    }

    this.loopbackTransport = new LocalLoopbackTransport((msg) => void this.handleClientMessage(LOCAL_HOST_PEER_ID, msg));
    this.messenger = new HostOutboundMessenger(this.options.adapter, this.loopbackTransport, this.peers);
    this.inactivityMonitor = new RoomInactivityMonitor(timeoutMs, () => {
      this.closeRoom("INACTIVITY_TIMEOUT");
      this.options.onInactivityTimeout?.();
    });
  }

  public getLocalLoopbackTransport(): LocalLoopbackTransport { return this.loopbackTransport; }
  public getLobbyState(): LobbyState { return this.lobby; }
  public getAuthoritativeMatchState(): MatchState { return this.matchState; }

  public connectLocalHostSession(): void {
    this.inactivityMonitor.recordActivity();
    void this.loopbackTransport.connect();
    this.messenger.sendWelcomeToPeer(LOCAL_HOST_PEER_ID, this.lobby.hostSeat, this.lobby, this.matchState);
    this.persistSnapshot();
    this.scheduleBotTurnIfNeeded();
  }

  public closeRoom(reason: RoomClosedReason): void {
    if (this.disposed) return;
    const message =
      reason === "INACTIVITY_TIMEOUT"
        ? "La sala se ha cerrado tras 10 minutos de inactividad."
        : "El anfitrión ha cerrado la sala.";
    this.messenger.broadcastToRemotePeers({ type: "ROOM_CLOSED", reason, message });
    if (
      reason === "INACTIVITY_TIMEOUT" ||
      this.matchState.phase === "LOBBY" ||
      this.matchState.phase === "MATCH_FINISHED"
    ) {
      clearHostMatchSnapshot(this.storage);
    }
    this.dispose();
  }

  public dispose(): void {
    this.disposed = true;
    this.inactivityMonitor.dispose();
    this.cpuScheduler.dispose();
  }

  public handleInboundEvent = (event: HostInboundEvent): void => {
    if (this.disposed) return;
    if (event.kind === "peerDisconnected") {
      this.handlePeerDisconnected(event.peerId);
      return;
    }
    if (event.kind === "peerMessage") {
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(event.rawJson);
      } catch {
        this.messenger.rejectPeer(event.peerId, "INVALID_JSON", "Malformed JSON frame");
        return;
      }
      const validated = ClientMessageSchema.safeParse(parsedJson);
      if (!validated.success) {
        this.messenger.rejectPeer(event.peerId, "INVALID_SCHEMA", validated.error.issues[0]?.message ?? "Invalid message payload");
        return;
      }
      void this.handleClientMessage(event.peerId, validated.data);
    }
  };

  public async handleClientMessage(peerId: string, message: ClientMessage): Promise<void> {
    if (this.disposed) return;

    switch (message.type) {
      case "PING":
        this.messenger.sendToPeer(peerId, { type: "PONG", clientTimestamp: message.clientTimestamp, serverTimestamp: Date.now() });
        return;
      case "JOIN_ROOM":
        this.applyPeerTransition(peerId, this.peers.tryJoinRoom(peerId, this.lobby, message));
        return;
      case "RECONNECT_SESSION":
        this.applyPeerTransition(peerId, this.peers.tryReconnectSession(peerId, this.lobby, message));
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
            this.persistSnapshot();
          }
        }
        return;
      case "GAME_ACTION":
        this.handleGameActionMessage(peerId, message.seq, message.action);
        return;
    }
  }

  private canExecuteLobbyCommand(peerId: string, message: ClientMessage): boolean {
    if (this.matchState.phase !== "LOBBY") return false;
    const callerSeat = this.peers.getSeatByPeer(peerId);
    if (callerSeat === this.lobby.hostSeat) return true;
    return message.type === "RENAME_PLAYER" && callerSeat === message.targetSeat;
  }

  private applyPeerTransition(peerId: string, result: PeerTransitionResult): void {
    if (!result.ok) {
      this.messenger.rejectPeer(peerId, result.code, result.message);
      return;
    }
    this.inactivityMonitor.recordActivity();
    this.lobby = result.lobby;
    this.messenger.sendWelcomeToPeer(peerId, result.seat, this.lobby, this.matchState);
    if (result.notifyConnectionChange) {
      this.messenger.broadcastToAllSeats({ type: "PEER_CONNECTION_CHANGED", seat: result.notifyConnectionChange.seat, connected: result.notifyConnectionChange.connected });
    }
    this.messenger.broadcastLobbyUpdate(this.lobby);
    this.persistSnapshot();
    if (this.matchState.phase === "DISCARD" || (this.matchState.phase !== "LOBBY" && !this.cpuScheduler.hasPending())) {
      this.scheduleBotTurnIfNeeded();
    }
  }

  private handlePeerDisconnected(peerId: string): void {
    const seat = this.peers.unbindPeer(peerId);
    if (seat === undefined) return;
    const occ = this.lobby.seats[seat];
    if (occ.kind === "HUMAN") {
      this.lobby = { ...this.lobby, seats: { ...this.lobby.seats, [seat]: { ...occ, connected: false } } };
    }
    if (!hasAnyConnectedHuman(this.lobby)) this.cpuScheduler.cancel();
    this.messenger.broadcastToAllSeats({ type: "PEER_CONNECTION_CHANGED", seat, connected: false });
    this.messenger.broadcastLobbyUpdate(this.lobby);
    this.persistSnapshot();
  }

  private handleGameActionMessage(peerId: string, seq: number, rawAction: GameAction): void {
    const callerSeat = this.peers.getSeatByPeer(peerId);
    if (callerSeat === undefined || seq <= this.peers.lastProcessedSeqBySeat[callerSeat]) return;

    if (rawAction.type === "START_MATCH") {
      if (callerSeat !== this.lobby.hostSeat) {
        this.messenger.rejectPeer(peerId, "ONLY_HOST_CAN_START", "Solo el anfitrión puede iniciar la partida.");
        return;
      }
      if (this.matchState.phase === "LOBBY") {
        if (!canHostStartMatch(this.lobby)) {
          this.messenger.rejectPeer(peerId, "GUEST_DISCONNECTED", "Hay un jugador desconectado en la mesa. Espera su reconexión para repartir.");
          return;
        }
        const { lobby: filledLobby, filledSeats } = autoFillEmptySeatsWithCpus(this.lobby, "OPTIMA");
        const enforceTactile = isSingleHumanWithThreeCpus(filledLobby) && filledLobby.rules.signalsMode !== "DIGITAL_TACTIL";
        const effectiveLobby = enforceTactile
          ? { ...filledLobby, rules: { ...filledLobby.rules, signalsMode: "DIGITAL_TACTIL" as const } }
          : filledLobby;
        if (filledSeats.length > 0 || enforceTactile) {
          this.lobby = effectiveLobby;
          this.messenger.broadcastLobbyUpdate(this.lobby);
        }
        this.matchState = {
          ...this.matchState,
          config: this.lobby.rules,
          ...(this.options.rngSeed === undefined ? { rngSeed: generateCryptoSeed() } : {}),
        };
      }
    }

    const result = applyGameAction(this.matchState, bindActionToCallerSeat(rawAction, callerSeat));
    if (!result.ok) {
      this.messenger.rejectPeer(peerId, result.errorCode, result.message);
      return;
    }

    this.inactivityMonitor.recordActivity();
    this.peers.lastProcessedSeqBySeat[callerSeat] = seq;
    this.commitStateTransition(result.state, result.events);
  }

  private commitStateTransition(nextState: MatchState, events: readonly EngineDomainEvent[]): void {
    this.matchState = nextState;
    this.seq += 1;
    this.persistSnapshot();
    this.messenger.syncPlayerViews(this.seq, this.matchState, events);
    this.scheduleBotTurnIfNeeded(events);
  }

  private scheduleBotTurnIfNeeded(recentEvents: readonly EngineDomainEvent[] = []): void {
    scheduleHostBotTurns(
      {
        isDisposed: () => this.disposed,
        getLobby: () => this.lobby,
        getMatchState: () => this.matchState,
        getAnimationSpeed: () =>
          this.options.animationSpeed ??
          this.lobby.animationSpeed ??
          useUiPreferencesStore.getState().animationSpeed,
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
