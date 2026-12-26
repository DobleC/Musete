import { SEATS, type SeatIndex } from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { DEFAULT_PLAYER_NAME, recomputeLobbyDisplayNames } from "./host-lobby-names.js";

export { DEFAULT_PLAYER_NAME };

export function isLobbyReadyToStart(lobby: LobbyState): boolean {
  return SEATS.every((s) => {
    const occ = lobby.seats[s];
    if (occ.kind === "BOT") return true;
    if (occ.kind === "HUMAN") return occ.connected;
    return false;
  });
}

export function canHostStartMatch(lobby: LobbyState): boolean {
  if (lobby.seats[lobby.hostSeat].kind === "EMPTY") return false;
  return SEATS.every((s) => {
    const occ = lobby.seats[s];
    return occ.kind !== "HUMAN" || occ.connected;
  });
}

export function hasAnyConnectedHuman(lobby: LobbyState): boolean {
  return SEATS.some((s) => {
    const occ = lobby.seats[s];
    return occ.kind === "HUMAN" && occ.connected;
  });
}

export function countHumanSeats(lobby: LobbyState | null | undefined): number {
  if (!lobby) return 0;
  let humans = 0;
  for (const s of SEATS) {
    if (lobby.seats[s].kind === "HUMAN") humans += 1;
  }
  return humans;
}

export function isSingleHumanWithThreeCpus(lobby: LobbyState): boolean {
  let humans = 0;
  let bots = 0;
  for (const s of SEATS) {
    const occ = lobby.seats[s];
    if (occ.kind === "HUMAN") humans += 1;
    else if (occ.kind === "BOT") bots += 1;
  }
  return humans === 1 && bots === 3;
}

export function normalizeRestoredLobbyConnections(lobby: LobbyState): LobbyState {
  const mapSeat = (seat: SeatIndex) => {
    const occ = lobby.seats[seat];
    if (occ.kind !== "HUMAN") return occ;
    return { ...occ, connected: occ.isHost || seat === lobby.hostSeat };
  };
  return recomputeLobbyDisplayNames({
    ...lobby,
    seats: {
      0: mapSeat(0),
      1: mapSeat(1),
      2: mapSeat(2),
      3: mapSeat(3),
    },
  });
}
