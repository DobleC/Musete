import {
  generateCryptoState256,
  type GameAction,
  type MatchState,
  type RoomRulesConfig,
  type SeatIndex,
} from "@musete/mus-engine";
import type { ClientMessage, LobbyState } from "@musete/shared-protocol";
import {
  autoFillEmptySeatsWithCpus,
  canHostStartMatch,
  createBotSeatOccupant,
  isSingleHumanWithThreeCpus,
} from "./host-lobby-manager.js";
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
      const movedIds = new Set<string>();
      for (const moved of swapRes.movedPeers) {
        movedIds.add(moved.peerId);
        messenger.sendWelcomeToPeer(
          moved.peerId,
          moved.seat,
          swapRes.lobby,
          matchState
        );
      }
      messenger.broadcastLobbyUpdate(swapRes.lobby, movedIds);
      return { lobby: swapRes.lobby, matchState, changed: true };
    }

    case "KICK_PLAYER": {
      const kickRes = peers.kickSeat(lobby, message.targetSeat);
      if (!kickRes) return { lobby, matchState, changed: false };
      if (kickRes.kickedPeerId !== undefined) {
        messenger.kickAndDisconnectPeer(
          kickRes.kickedPeerId,
          "El anfitrión te ha retirado de la mesa."
        );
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

export function prepareHostGameActionTransition(params: {
  readonly peerId: string;
  readonly callerSeat: SeatIndex;
  readonly rawAction: GameAction;
  readonly lobby: LobbyState;
  readonly matchState: MatchState;
  readonly fixedRngSeed: number | undefined;
  readonly messenger: HostOutboundMessenger;
}): { readonly ok: true; readonly lobby: LobbyState; readonly matchState: MatchState } | { readonly ok: false } {
  const { peerId, callerSeat, rawAction, fixedRngSeed, messenger } = params;
  let { lobby, matchState } = params;

  if (rawAction.type === "START_MATCH") {
    if (callerSeat !== lobby.hostSeat) {
      messenger.rejectPeer(peerId, "ONLY_HOST_CAN_START", "Solo el anfitrión puede iniciar la partida.");
      return { ok: false };
    }
    if (matchState.phase === "LOBBY") {
      if (!canHostStartMatch(lobby)) {
        messenger.rejectPeer(
          peerId,
          "GUEST_DISCONNECTED",
          "Hay un jugador desconectado en la mesa. Espera su reconexión para repartir."
        );
        return { ok: false };
      }
      const { lobby: filledLobby, filledSeats } = autoFillEmptySeatsWithCpus(lobby, "OPTIMA");
      const enforceTactile =
        isSingleHumanWithThreeCpus(filledLobby) && filledLobby.rules.signalsMode !== "DIGITAL_TACTIL";
      const effectiveLobby = enforceTactile
        ? { ...filledLobby, rules: { ...filledLobby.rules, signalsMode: "DIGITAL_TACTIL" as const } }
        : filledLobby;
      if (filledSeats.length > 0 || enforceTactile) {
        lobby = effectiveLobby;
        messenger.broadcastLobbyUpdate(lobby);
      }
      const freshRng = fixedRngSeed === undefined ? generateCryptoState256() : undefined;
      matchState = {
        ...matchState,
        config: lobby.rules,
        ...(freshRng !== undefined ? { rngSeed: freshRng[0] | 0, rngState: freshRng } : {}),
      };
    }
  } else if (
    rawAction.type === "CONTINUE_AFTER_SHOWDOWN" &&
    fixedRngSeed === undefined
  ) {
    const freshRng = generateCryptoState256();
    matchState = {
      ...matchState,
      rngSeed: freshRng[0] | 0,
      rngState: freshRng,
    };
  }

  return { ok: true, lobby, matchState };
}
