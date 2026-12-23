import type { MatchState, RoomRulesConfig } from "@musete/mus-engine";
import type { ClientMessage, LobbyState } from "@musete/shared-protocol";
import { createBotSeatOccupant } from "./host-lobby-manager.js";
import { recomputeLobbyDisplayNames, renameLobbyOccupant } from "./host-lobby-names.js";
import type { HostOutboundMessenger } from "./host-outbound-messenger.js";
import type { HostPeerRegistry } from "./host-peer-registry.js";

export type HostLobbyCommandMessage = Extract<
  ClientMessage,
  | { type: "CONFIGURE_BOT_SEAT" }
  | { type: "UPDATE_ROOM_RULES" }
  | { type: "SWAP_SEATS" }
  | { type: "KICK_PLAYER" }
  | { type: "RENAME_PLAYER" }
>;

export interface HostLobbyCommandOutcome {
  readonly lobby: LobbyState;
  readonly matchState: MatchState;
  readonly changed: boolean;
}

/**
 * Executes authoritative host-only lobby management commands in `LOBBY` phase:
 * CPU assignment, rule updates, seat swapping, kicking guests, and renaming seats.
 */
export function executeHostLobbyCommand(params: {
  readonly lobby: LobbyState;
  readonly matchState: MatchState;
  readonly peers: HostPeerRegistry;
  readonly messenger: HostOutboundMessenger;
  readonly message: HostLobbyCommandMessage;
}): HostLobbyCommandOutcome {
  const { lobby, matchState, peers, messenger, message } = params;

  switch (message.type) {
    case "CONFIGURE_BOT_SEAT": {
      if (
        message.seat === lobby.hostSeat ||
        lobby.seats[message.seat].kind === "HUMAN"
      ) {
        return { lobby, matchState, changed: false };
      }
      const nextOcc =
        message.botProfile === null
          ? { kind: "EMPTY" as const, seat: message.seat }
          : createBotSeatOccupant(message.seat, message.botProfile);
      const nextLobby = recomputeLobbyDisplayNames({
        ...lobby,
        seats: { ...lobby.seats, [message.seat]: nextOcc },
      });
      messenger.broadcastLobbyUpdate(nextLobby);
      return { lobby: nextLobby, matchState, changed: true };
    }

    case "UPDATE_ROOM_RULES": {
      const updatedRules: RoomRulesConfig = {
        ...lobby.rules,
        ...(message.rules as Partial<RoomRulesConfig>),
      };
      const nextLobby: LobbyState = { ...lobby, rules: updatedRules };
      const nextMatch: MatchState = { ...matchState, config: updatedRules };
      messenger.broadcastLobbyUpdate(nextLobby);
      return { lobby: nextLobby, matchState: nextMatch, changed: true };
    }

    case "SWAP_SEATS": {
      const swapRes = peers.swapSeats(lobby, message.seatA, message.seatB);
      if (!swapRes) return { lobby, matchState, changed: false };
      for (const moved of swapRes.movedPeers) {
        messenger.sendWelcomeToPeer(
          moved.peerId,
          moved.seat,
          swapRes.lobby,
          matchState
        );
      }
      messenger.broadcastLobbyUpdate(swapRes.lobby);
      return { lobby: swapRes.lobby, matchState, changed: true };
    }

    case "KICK_PLAYER": {
      const kickRes = peers.kickSeat(lobby, message.targetSeat);
      if (!kickRes) return { lobby, matchState, changed: false };
      if (kickRes.kickedPeerId !== undefined) {
        messenger.sendToPeer(kickRes.kickedPeerId, {
          type: "KICKED_FROM_ROOM",
          message: "El anfitrión te ha retirado de la mesa.",
        });
      }
      messenger.broadcastLobbyUpdate(kickRes.lobby);
      return { lobby: kickRes.lobby, matchState, changed: true };
    }

    case "RENAME_PLAYER": {
      if (lobby.seats[message.targetSeat].kind === "EMPTY") {
        return { lobby, matchState, changed: false };
      }
      const nextLobby = renameLobbyOccupant(
        lobby,
        message.targetSeat,
        message.displayName
      );
      messenger.broadcastLobbyUpdate(nextLobby);
      return { lobby: nextLobby, matchState, changed: true };
    }
  }
}
