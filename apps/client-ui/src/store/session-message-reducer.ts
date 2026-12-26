import type { EngineDomainEvent } from "@musete/mus-engine";
import type { AnimationSpeed, ServerMessage } from "@musete/shared-protocol";
import { sessionRuntime } from "./session-runtime.js";
import {
  clearSavedGuestReconnectToken,
  parseQrRoomParamsFromLocation,
} from "./session-url-helpers.js";
import { useUiPreferencesStore } from "./use-ui-preferences-store.js";
import type { SessionStoreState } from "./use-session-store.js";

export const RESET_ROOM_STATE = {
  role: "NONE" as const,
  connectionState: "DISCONNECTED" as const,
  assignedSeat: null,
  lobby: null,
  playerView: null,
  recentEvents: [] as EngineDomainEvent[],
  hostServerInfo: null,
  selectedQrUrl: null,
};

export function syncSpeedIfChanged(speed: AnimationSpeed | undefined): void {
  if (!speed) return;
  const uiStore = useUiPreferencesStore.getState();
  if (uiStore.animationSpeed !== speed) {
    uiStore.setAnimationSpeed(speed);
  }
}

type StoreSetter = (
  partial:
    | Partial<SessionStoreState>
    | ((state: SessionStoreState) => Partial<SessionStoreState> | SessionStoreState)
) => void;

export function createSessionMessageHandler(
  set: StoreSetter,
  get: () => SessionStoreState
): (msg: ServerMessage) => void {
  return (msg: ServerMessage): void => {
    switch (msg.type) {
      case "WELCOME_SESSION":
        syncSpeedIfChanged(msg.lobby.animationSpeed);
        set({
          assignedSeat: msg.assignedSeat,
          lobby: msg.lobby,
          playerView: msg.playerView,
          errorBanner: null,
        });
        break;
      case "LOBBY_UPDATED":
        syncSpeedIfChanged(msg.lobby.animationSpeed);
        set({ lobby: msg.lobby });
        break;
      case "PLAYER_VIEW_SYNC":
        set({
          playerView: msg.playerView,
          recentEvents: msg.events,
          errorBanner: null,
        });
        break;
      case "PEER_CONNECTION_CHANGED":
        set((state) => {
          if (!state.lobby) return state;
          const occ = state.lobby.seats[msg.seat];
          if (occ.kind !== "HUMAN") return state;
          return {
            lobby: {
              ...state.lobby,
              seats: {
                ...state.lobby.seats,
                [msg.seat]: { ...occ, connected: msg.connected },
              },
            },
          };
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
        if (
          get().role === "GUEST_LAN" &&
          !get().lobby &&
          (msg.code === "INVALID_PIN" || msg.code === "ROOM_FULL")
        ) {
          sessionRuntime.cleanupAll();
          set({ ...RESET_ROOM_STATE, errorBanner: msg.message });
          break;
        }
        set({ errorBanner: msg.message });
        break;
      case "PONG":
        break;
    }
  };
}
