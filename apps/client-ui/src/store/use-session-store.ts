import { create } from "zustand";
import { formatRoomPin, type AnimationSpeed, type ClientMessage, type LobbyState, type PublicPlayerView, type ServerMessage, type TransportConnectionState } from "@musete/shared-protocol";
import type { BotProfile, EngineDomainEvent, GameAction, RoomRulesConfig, SeatIndex } from "@musete/mus-engine";
import { getPlatformAdapter, WsClientTransport, type DiscoveredLanRoom, type HostServerInfo } from "../adapters/index.js";
import { DEFAULT_PLAYER_NAME, HostMatchController, clearHostMatchSnapshot, loadHostMatchSnapshot, type HostMatchSnapshot } from "../host/index.js";
import { sessionRuntime } from "./session-runtime.js";
import { useUiPreferencesStore } from "./use-ui-preferences-store.js";
import { buildHttpInviteUrlFromWsUrl, buildWsUrlFromHostInput, clearSavedGuestReconnectToken, getSavedDisplayName, getSavedGuestReconnectToken, getSavedRoomName, parseQrRoomParamsFromLocation, purgeStaleOrOtherRoomGuestTokens, saveDisplayName, saveGuestReconnectToken } from "./session-url-helpers.js";

export type SessionRole = "NONE" | "HOST_LAN" | "SOLO_LOCAL" | "GUEST_LAN";

export interface SessionStoreState {
  role: SessionRole;
  displayName: string;
  connectionState: TransportConnectionState;
  assignedSeat: SeatIndex | null;
  lobby: LobbyState | null;
  playerView: PublicPlayerView | null;
  recentEvents: EngineDomainEvent[];
  hostServerInfo: HostServerInfo | null;
  selectedQrUrl: string | null;
  discoveredRooms: DiscoveredLanRoom[];
  isScanningMdns: boolean;
  errorBanner: string | null;
  savedSnapshot: HostMatchSnapshot | null;

  setDisplayName: (name: string) => void;
  clearError: () => void;
  selectQrUrl: (url: string) => void;
  refreshSavedSnapshot: () => void;
  discardSavedSnapshot: () => void;

  startHostLanRoom: (roomName: string, rules?: Partial<RoomRulesConfig>) => Promise<void>;
  startSoloMatchWithBots: (rules?: Partial<RoomRulesConfig>) => Promise<void>;
  restoreSavedHostSession: () => Promise<void>;
  joinRemoteLanRoom: (params: { wsUrl?: string; hostInput?: string; pin: string }) => Promise<void>;
  leaveSession: () => Promise<void>;

  startRoomDiscovery: () => Promise<void>;
  stopRoomDiscovery: () => Promise<void>;

  selectSeat: (targetSeat: SeatIndex) => Promise<void>;
  swapSeats: (seatA: SeatIndex, seatB: SeatIndex) => Promise<void>;
  kickPlayer: (targetSeat: SeatIndex) => Promise<void>;
  renamePlayer: (targetSeat: SeatIndex, displayName: string) => Promise<void>;
  configureBotSeat: (seat: SeatIndex, profile: BotProfile | null) => Promise<void>;
  updateRoomRules: (rules: Partial<RoomRulesConfig>) => Promise<void>;
  updateAnimationSpeed: (speed: AnimationSpeed) => Promise<void>;
  dispatchGameAction: (action: GameAction) => Promise<void>;
}

const RESET_ROOM_STATE = {
  role: "NONE" as const,
  connectionState: "DISCONNECTED" as const,
  assignedSeat: null,
  lobby: null,
  playerView: null,
  recentEvents: [] as EngineDomainEvent[],
  hostServerInfo: null,
  selectedQrUrl: null,
};

export const useSessionStore = create<SessionStoreState>()((set, get) => {
  const handleHostInactivityTimeout = (): void => {
    const adapter = getPlatformAdapter();
    if (get().role === "HOST_LAN" && adapter.canHostLanServer()) {
      void adapter.stopLanHost().catch(() => {});
    }
    sessionRuntime.cleanupAll();
    set({
      ...RESET_ROOM_STATE,
      savedSnapshot: null,
      errorBanner: "La sala se ha cerrado tras 10 minutos de inactividad.",
    });
  };

  const handleServerMessage = (msg: ServerMessage): void => {
    switch (msg.type) {
      case "WELCOME_SESSION":
        if (msg.lobby.animationSpeed) {
          useUiPreferencesStore.getState().setAnimationSpeed(msg.lobby.animationSpeed);
        }
        set({ assignedSeat: msg.assignedSeat, lobby: msg.lobby, playerView: msg.playerView, errorBanner: null });
        break;
      case "LOBBY_UPDATED":
        if (msg.lobby.animationSpeed) {
          useUiPreferencesStore.getState().setAnimationSpeed(msg.lobby.animationSpeed);
        }
        set({ lobby: msg.lobby });
        break;
      case "PLAYER_VIEW_SYNC":
        set({ playerView: msg.playerView, recentEvents: msg.events, errorBanner: null });
        break;
      case "PEER_CONNECTION_CHANGED":
        set((state) => {
          if (!state.lobby) return state;
          const occ = state.lobby.seats[msg.seat];
          if (occ.kind !== "HUMAN") return state;
          return { lobby: { ...state.lobby, seats: { ...state.lobby.seats, [msg.seat]: { ...occ, connected: msg.connected } } } };
        });
        break;
      case "KICKED_FROM_ROOM":
      case "ROOM_CLOSED": {
        const pin = get().lobby?.pin ?? parseQrRoomParamsFromLocation()?.pin;
        if (pin) clearSavedGuestReconnectToken(pin);
        sessionRuntime.cleanupAll();
        set({ ...RESET_ROOM_STATE, errorBanner: msg.message });
        break;
      }
      case "ACTION_REJECTED":
        set({ errorBanner: msg.message });
        break;
      case "PONG":
        break;
    }
  };

  const launchHostController = async (controller: HostMatchController, role: "HOST_LAN" | "SOLO_LOCAL"): Promise<void> => {
    const adapter = getPlatformAdapter();
    await get().stopRoomDiscovery();
    sessionRuntime.cleanupAll();
    sessionRuntime.setController(controller);

    try {
      let serverInfo: HostServerInfo | null = null;
      if (role === "HOST_LAN" && adapter.canHostLanServer()) {
        const lobby = controller.getLobbyState();
        serverInfo = await adapter.startLanHost(
          { roomName: lobby.roomName, pin: lobby.pin, deckMode: lobby.rules.deckMode, targetScore: lobby.rules.targetScore },
          controller.handleInboundEvent
        );
      }
      sessionRuntime.bindTransport(controller.getLocalLoopbackTransport(), (connectionState) => set({ connectionState }), handleServerMessage);
      set({ role, hostServerInfo: serverInfo, selectedQrUrl: serverInfo?.primaryUrl ?? null, errorBanner: null });
      controller.connectLocalHostSession();
      sessionRuntime.setWakeLockRelease(await adapter.requestWakeLock());
    } catch (err) {
      sessionRuntime.cleanupAll();
      set({ errorBanner: err instanceof Error ? err.message : "Error al iniciar la sala" });
    }
  };

  const sendSafe = async (msg: ClientMessage): Promise<void> => {
    try {
      await sessionRuntime.send(msg);
    } catch (err) {
      set({ errorBanner: err instanceof Error ? err.message : "Error de red con la mesa" });
    }
  };

  return {
    ...RESET_ROOM_STATE,
    displayName: getSavedDisplayName() || DEFAULT_PLAYER_NAME,
    discoveredRooms: [],
    isScanningMdns: false,
    errorBanner: null,
    savedSnapshot: loadHostMatchSnapshot(),

    setDisplayName: (name) => {
      saveDisplayName(name);
      set({ displayName: name });
    },
    clearError: () => set({ errorBanner: null }),
    selectQrUrl: (url) => set({ selectedQrUrl: url }),
    refreshSavedSnapshot: () => set({ savedSnapshot: loadHostMatchSnapshot() }),
    discardSavedSnapshot: () => {
      clearHostMatchSnapshot();
      set({ savedSnapshot: null });
    },

    startHostLanRoom: async (roomName, rules) => {
      const pin = formatRoomPin(Math.floor(1000 + Math.random() * 9000));
      const controller = new HostMatchController({
        adapter: getPlatformAdapter(),
        roomName,
        pin,
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        ...(rules ? { initialRules: rules } : {}),
        fillWithBots: false,
        onInactivityTimeout: handleHostInactivityTimeout,
      });
      await launchHostController(controller, "HOST_LAN");
    },

    startSoloMatchWithBots: async (rules) => {
      const pin = formatRoomPin(Math.floor(1000 + Math.random() * 9000));
      const controller = new HostMatchController({
        adapter: getPlatformAdapter(),
        roomName: getSavedRoomName() || "Musete",
        pin,
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        ...(rules ? { initialRules: rules } : {}),
        fillWithBots: true,
        inactivityTimeoutMs: null,
      });
      await launchHostController(controller, "SOLO_LOCAL");
    },

    restoreSavedHostSession: async () => {
      const snap = loadHostMatchSnapshot();
      if (!snap) {
        set({ savedSnapshot: null });
        return;
      }
      const adapter = getPlatformAdapter();
      const controller = new HostMatchController({
        adapter,
        roomName: snap.lobby.roomName,
        pin: snap.lobby.pin,
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        restoreSnapshot: snap,
        onInactivityTimeout: handleHostInactivityTimeout,
      });
      await launchHostController(controller, adapter.canHostLanServer() ? "HOST_LAN" : "SOLO_LOCAL");
    },

    joinRemoteLanRoom: async ({ wsUrl, hostInput, pin }) => {
      const adapter = getPlatformAdapter();
      await get().stopRoomDiscovery();
      sessionRuntime.cleanupAll();

      const normalizedPin = pin.trim();
      purgeStaleOrOtherRoomGuestTokens(normalizedPin);
      const targetWsUrl = wsUrl ?? buildWsUrlFromHostInput(hostInput ?? "127.0.0.1:6498");
      const savedToken = getSavedGuestReconnectToken(normalizedPin);

      sessionRuntime.setWakeLockRelease(await adapter.requestWakeLock());
      const wsTransport = new WsClientTransport({
        wsUrl: targetWsUrl,
        pin: normalizedPin,
        displayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        ...(savedToken ? { initialReconnectToken: savedToken } : {}),
        onTokenReceived: (token) => saveGuestReconnectToken(normalizedPin, token),
        onTokenInvalidated: () => clearSavedGuestReconnectToken(normalizedPin),
      });

      sessionRuntime.bindTransport(
        wsTransport,
        (connectionState) => {
          if (connectionState === "DISCONNECTED" && get().role === "GUEST_LAN" && !get().lobby) {
            set((prev) => ({
              role: "NONE",
              connectionState,
              errorBanner:
                prev.errorBanner ??
                `No se pudo conectar con la mesa (${targetWsUrl}). Comprueba el PIN, la red Wi-Fi/Hotspot o el Firewall de Windows.`,
            }));
            return;
          }
          set({ connectionState });
        },
        handleServerMessage
      );
      const guestInviteUrl = buildHttpInviteUrlFromWsUrl(targetWsUrl, normalizedPin);
      set({ role: "GUEST_LAN", hostServerInfo: null, selectedQrUrl: guestInviteUrl, errorBanner: null });
      await wsTransport.connect();
    },

    leaveSession: async () => {
      const adapter = getPlatformAdapter();
      sessionRuntime.getController()?.closeRoom("HOST_CLOSED");
      if (get().role === "HOST_LAN" && adapter.canHostLanServer()) {
        await adapter.stopLanHost().catch(() => {});
      }
      sessionRuntime.cleanupAll();
      set({ ...RESET_ROOM_STATE, errorBanner: null, savedSnapshot: loadHostMatchSnapshot() });
    },

    startRoomDiscovery: async () => {
      const adapter = getPlatformAdapter();
      await get().stopRoomDiscovery();
      set({ discoveredRooms: [], isScanningMdns: true });
      try {
        const stopFn = await adapter.scanLanRooms((room) => {
          set((state) => ({ discoveredRooms: [...state.discoveredRooms.filter((r) => r.fullname !== room.fullname), room] }));
        });
        sessionRuntime.setMdnsStopFn(stopFn);
      } catch {
        set({ isScanningMdns: false });
      }
    },

    stopRoomDiscovery: async () => {
      await sessionRuntime.stopMdns();
      set({ isScanningMdns: false });
    },

    selectSeat: async (targetSeat) => sendSafe({ type: "SELECT_SEAT", targetSeat }),
    swapSeats: async (seatA, seatB) => sendSafe({ type: "SWAP_SEATS", seatA, seatB }),
    kickPlayer: async (targetSeat) => sendSafe({ type: "KICK_PLAYER", targetSeat }),
    renamePlayer: async (targetSeat, displayName) => sendSafe({ type: "RENAME_PLAYER", targetSeat, displayName }),
    configureBotSeat: async (seat, botProfile) => sendSafe({ type: "CONFIGURE_BOT_SEAT", seat, botProfile }),
    updateRoomRules: async (rules) => sendSafe({ type: "UPDATE_ROOM_RULES", rules }),
    updateAnimationSpeed: async (animationSpeed) => {
      useUiPreferencesStore.getState().setAnimationSpeed(animationSpeed);
      await sendSafe({ type: "UPDATE_ANIMATION_SPEED", animationSpeed });
    },
    dispatchGameAction: async (action) => sendSafe({ type: "GAME_ACTION", seq: sessionRuntime.nextSeq(), action }),
  };
});
