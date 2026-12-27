import { create } from "zustand";
import { ROOM_INACTIVITY_TIMEOUT_MS, type AnimationSpeed, type ClientMessage, type LobbyState, type PublicPlayerView, type TransportConnectionState } from "@musete/shared-protocol";
import type { BotProfile, EngineDomainEvent, GameAction, RoomRulesConfig, SeatIndex } from "@musete/mus-engine";
import { getPlatformAdapter, WsClientTransport, type DiscoveredLanRoom, type HostServerInfo } from "../adapters/index.js";
import { DEFAULT_PLAYER_NAME } from "../host/host-lobby-names.js";
import type { HostMatchController } from "../host/host-match-controller.js";
import { clearHostMatchSnapshot, loadHostMatchSnapshot, type HostMatchSnapshot } from "../host/match-snapshot-storage.js";
import { RESET_ROOM_STATE, createSessionMessageHandler, syncSpeedIfChanged } from "./session-message-reducer.js";
import { sessionRuntime } from "./session-runtime.js";
import { buildHttpInviteUrlFromWsUrl, buildWsUrlFromHostInput, clearSavedGuestReconnectToken, generateCryptoRoomPin, getSavedDisplayName, getSavedGuestReconnectToken, getSavedRoomName, mergeDiscoveredLanRooms, purgeStaleOrOtherRoomGuestTokens, saveDisplayName, saveGuestReconnectToken } from "./session-url-helpers.js";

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
  refreshRoomDiscovery: () => Promise<void>;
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

export const useSessionStore = create<SessionStoreState>()((set, get) => {
  const handleServerMessage = createSessionMessageHandler(set, get);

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

  const launchHostController = async (controller: HostMatchController, role: "HOST_LAN" | "SOLO_LOCAL", epoch: number): Promise<void> => {
    const adapter = getPlatformAdapter();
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
      if (sessionRuntime.getSessionEpoch() !== epoch) {
        controller.dispose();
        if (serverInfo && adapter.canHostLanServer()) await adapter.stopLanHost().catch(() => {});
        return;
      }
      sessionRuntime.bindTransport(controller.getLocalLoopbackTransport(), (connectionState) => set({ connectionState }), handleServerMessage);
      set({ role, hostServerInfo: serverInfo, selectedQrUrl: serverInfo?.primaryUrl ?? null, errorBanner: null });
      controller.connectLocalHostSession();
      const wakeRelease = await adapter.requestWakeLock();
      if (sessionRuntime.getSessionEpoch() !== epoch) {
        await wakeRelease().catch(() => {});
        return;
      }
      sessionRuntime.setWakeLockRelease(wakeRelease);
    } catch (err) {
      sessionRuntime.cleanupAll();
      set({ errorBanner: err instanceof Error ? err.message : "Error al iniciar la sala" });
    }
  };

  const beginDiscoveryScan = async (preserveExisting: boolean): Promise<void> => {
    const adapter = getPlatformAdapter();
    await get().stopRoomDiscovery();
    const scanEpoch = sessionRuntime.nextMdnsScanEpoch();
    set((prev) => ({
      discoveredRooms: preserveExisting ? prev.discoveredRooms : [],
      isScanningMdns: true,
    }));
    try {
      const stopFn = await adapter.scanLanRooms((room) => {
        if (sessionRuntime.getMdnsScanEpoch() !== scanEpoch) return;
        set((state) => ({
          discoveredRooms: mergeDiscoveredLanRooms(state.discoveredRooms, room),
        }));
      });
      sessionRuntime.setMdnsStopFn(stopFn, scanEpoch);
    } catch {
      if (sessionRuntime.getMdnsScanEpoch() === scanEpoch) set({ isScanningMdns: false });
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

    setDisplayName: (name) => { saveDisplayName(name); set({ displayName: name }); },
    clearError: () => set({ errorBanner: null }),
    selectQrUrl: (url) => set({ selectedQrUrl: url }),
    refreshSavedSnapshot: () => set({ savedSnapshot: loadHostMatchSnapshot() }),
    discardSavedSnapshot: () => { clearHostMatchSnapshot(); set({ savedSnapshot: null }); },

    startHostLanRoom: async (roomName, rules) => {
      sessionRuntime.cleanupAll();
      const epoch = sessionRuntime.nextSessionEpoch();
      await get().stopRoomDiscovery();
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const { HostMatchController: HostCtrl } = await import("../host/host-match-controller.js");
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const controller = new HostCtrl({
        adapter: getPlatformAdapter(),
        roomName,
        pin: generateCryptoRoomPin(),
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        ...(rules ? { initialRules: rules } : {}),
        fillWithBots: false,
        onInactivityTimeout: handleHostInactivityTimeout,
      });
      await launchHostController(controller, "HOST_LAN", epoch);
    },

    startSoloMatchWithBots: async (rules) => {
      sessionRuntime.cleanupAll();
      const epoch = sessionRuntime.nextSessionEpoch();
      await get().stopRoomDiscovery();
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const { HostMatchController: HostCtrl } = await import("../host/host-match-controller.js");
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const controller = new HostCtrl({
        adapter: getPlatformAdapter(),
        roomName: getSavedRoomName() || "Musete",
        pin: generateCryptoRoomPin(),
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        ...(rules ? { initialRules: rules } : {}),
        fillWithBots: true,
        inactivityTimeoutMs: null,
      });
      await launchHostController(controller, "SOLO_LOCAL", epoch);
    },

    restoreSavedHostSession: async () => {
      const snap = loadHostMatchSnapshot();
      if (!snap) { set({ savedSnapshot: null }); return; }
      sessionRuntime.cleanupAll();
      const epoch = sessionRuntime.nextSessionEpoch();
      await get().stopRoomDiscovery();
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const adapter = getPlatformAdapter();
      const isLanHost = adapter.canHostLanServer();
      const { HostMatchController: HostCtrl } = await import("../host/host-match-controller.js");
      if (sessionRuntime.getSessionEpoch() !== epoch) return;
      const controller = new HostCtrl({
        adapter,
        roomName: snap.lobby.roomName,
        pin: snap.lobby.pin,
        hostDisplayName: get().displayName.trim() || DEFAULT_PLAYER_NAME,
        restoreSnapshot: snap,
        inactivityTimeoutMs: isLanHost ? ROOM_INACTIVITY_TIMEOUT_MS : null,
        onInactivityTimeout: handleHostInactivityTimeout,
      });
      await launchHostController(controller, isLanHost ? "HOST_LAN" : "SOLO_LOCAL", epoch);
    },

    joinRemoteLanRoom: async ({ wsUrl, hostInput, pin }) => {
      const adapter = getPlatformAdapter();
      sessionRuntime.cleanupAll();
      const epoch = sessionRuntime.nextSessionEpoch();
      await get().stopRoomDiscovery();
      if (sessionRuntime.getSessionEpoch() !== epoch) return;

      const normalizedPin = pin.trim();
      purgeStaleOrOtherRoomGuestTokens(normalizedPin);
      const targetWsUrl = wsUrl ?? buildWsUrlFromHostInput(hostInput ?? "127.0.0.1:6498");
      const savedToken = getSavedGuestReconnectToken(normalizedPin);

      const wakeRelease = await adapter.requestWakeLock();
      if (sessionRuntime.getSessionEpoch() !== epoch) { await wakeRelease().catch(() => {}); return; }
      sessionRuntime.setWakeLockRelease(wakeRelease);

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
          if (connectionState === "DISCONNECTED" && get().role === "GUEST_LAN") {
            const hadLobby = get().lobby !== null;
            sessionRuntime.cleanupAll();
            set((prev) => ({
              ...RESET_ROOM_STATE,
              errorBanner: prev.errorBanner ?? (hadLobby
                ? "La conexión con la mesa local ha finalizado."
                : `No se pudo conectar con la mesa (${targetWsUrl}). Comprueba el PIN, la red Wi-Fi/Hotspot o el Firewall de Windows.`),
            }));
            return;
          }
          set({ connectionState });
        },
        handleServerMessage
      );
      set({ role: "GUEST_LAN", hostServerInfo: null, selectedQrUrl: buildHttpInviteUrlFromWsUrl(targetWsUrl, normalizedPin), errorBanner: null });
      await wsTransport.connect();
    },

    leaveSession: async () => {
      const adapter = getPlatformAdapter();
      const activeRole = get().role;
      const activePin = get().lobby?.pin;
      const activeCtrl = sessionRuntime.getController();
      if (activeRole === "GUEST_LAN") {
        if (activePin) clearSavedGuestReconnectToken(activePin);
        await sessionRuntime.send({ type: "LEAVE_ROOM" }).catch(() => {});
      }
      if (activeCtrl) await activeCtrl.closeRoom("HOST_CLOSED");
      if (activeRole === "HOST_LAN" && adapter.canHostLanServer()) {
        await adapter.stopLanHost().catch(() => {});
      }
      sessionRuntime.cleanupAll();
      set({ ...RESET_ROOM_STATE, errorBanner: null, savedSnapshot: loadHostMatchSnapshot() });
    },

    startRoomDiscovery: async () => beginDiscoveryScan(false),
    refreshRoomDiscovery: async () => beginDiscoveryScan(true),
    stopRoomDiscovery: async () => { await sessionRuntime.stopMdns(); set({ isScanningMdns: false }); },
    selectSeat: async (targetSeat) => sendSafe({ type: "SELECT_SEAT", targetSeat }),
    swapSeats: async (seatA, seatB) => sendSafe({ type: "SWAP_SEATS", seatA, seatB }),
    kickPlayer: async (targetSeat) => sendSafe({ type: "KICK_PLAYER", targetSeat }),
    renamePlayer: async (targetSeat, displayName) => sendSafe({ type: "RENAME_PLAYER", targetSeat, displayName }),
    configureBotSeat: async (seat, botProfile) => sendSafe({ type: "CONFIGURE_BOT_SEAT", seat, botProfile }),
    updateRoomRules: async (rules) => sendSafe({ type: "UPDATE_ROOM_RULES", rules }),
    updateAnimationSpeed: async (animationSpeed) => {
      syncSpeedIfChanged(animationSpeed);
      await sendSafe({ type: "UPDATE_ANIMATION_SPEED", animationSpeed });
    },
    dispatchGameAction: async (action) => sendSafe({ type: "GAME_ACTION", seq: sessionRuntime.nextSeq(), action }),
  };
});
