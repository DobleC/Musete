import { SEATS, type SeatIndex } from "@musete/mus-engine";
import type { LobbyState, SeatOccupant } from "@musete/shared-protocol";

export const DEFAULT_PLAYER_NAME = "Jugador";
export const DEFAULT_ROOM_NAME = "Mesa Musete";

const MAX_DISPLAY_NAME_LENGTH = 24;
const MAX_ROOM_NAME_LENGTH = 32;
const INVISIBLE_UNICODE_REGEX = /[\p{Cf}\p{Cc}]/gu;

export function getDefaultCpuSeatName(seat: SeatIndex): string {
  return `CPU ${seat + 1}`;
}

export function stripInvisibleCharacters(raw: string): string {
  return raw.replace(INVISIBLE_UNICODE_REGEX, "");
}

export function normalizeBasePlayerName(raw: string): string {
  const collapsed = stripInvisibleCharacters(raw)
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_DISPLAY_NAME_LENGTH)
    .trim();
  return collapsed.length > 0 ? collapsed : DEFAULT_PLAYER_NAME;
}

export function normalizeRoomName(raw: string, fallback = DEFAULT_ROOM_NAME): string {
  const collapsed = stripInvisibleCharacters(raw)
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_ROOM_NAME_LENGTH)
    .trim();
  return collapsed.length > 0 ? collapsed : fallback;
}

function formatSeatDisambiguatedName(baseName: string, seat: SeatIndex): string {
  const suffix = ` ${seat + 1}`;
  const maxPrefixLength = MAX_DISPLAY_NAME_LENGTH - suffix.length;
  const trimmedPrefix = baseName.slice(0, maxPrefixLength).trimEnd();
  return `${trimmedPrefix}${suffix}`;
}

function resolveOccupantBaseName(occ: SeatOccupant, seat: SeatIndex): string | null {
  if (occ.kind === "EMPTY") return null;
  if (occ.kind === "HUMAN") {
    return normalizeBasePlayerName(occ.baseName ?? occ.displayName);
  }
  if (occ.baseName !== undefined) {
    return normalizeBasePlayerName(occ.baseName);
  }
  return getDefaultCpuSeatName(seat);
}

/**
 * Recomputes effective `displayName` across all 4 seats:
 * - Single unique name keeps its base name (e.g. "Jugador").
 * - 2+ seats sharing the same base name (case-insensitive) receive their
 *   1-based seat number appended (e.g. "Jugador 1" and "Jugador 2").
 */
export function recomputeLobbyDisplayNames(lobby: LobbyState): LobbyState {
  const baseBySeat: Record<SeatIndex, string | null> = {
    0: resolveOccupantBaseName(lobby.seats[0], 0),
    1: resolveOccupantBaseName(lobby.seats[1], 1),
    2: resolveOccupantBaseName(lobby.seats[2], 2),
    3: resolveOccupantBaseName(lobby.seats[3], 3),
  };

  const counts = new Map<string, number>();
  for (const s of SEATS) {
    const base = baseBySeat[s];
    if (base !== null) {
      const key = base.toLocaleLowerCase("es-ES");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const buildSeat = (seat: SeatIndex): SeatOccupant => {
    const occ = lobby.seats[seat];
    const base = baseBySeat[seat];
    if (occ.kind === "EMPTY" || base === null) {
      return { kind: "EMPTY", seat };
    }
    const isShared = (counts.get(base.toLocaleLowerCase("es-ES")) ?? 0) >= 2;
    const displayName = isShared
      ? formatSeatDisambiguatedName(base, seat)
      : base;

    if (occ.kind === "HUMAN") {
      return {
        ...occ,
        seat,
        baseName: base,
        displayName,
      };
    }

    return {
      kind: "BOT",
      seat,
      displayName,
      ...(occ.baseName !== undefined ? { baseName: base } : {}),
      botProfile: occ.botProfile,
    };
  };

  return {
    ...lobby,
    seats: {
      0: buildSeat(0),
      1: buildSeat(1),
      2: buildSeat(2),
      3: buildSeat(3),
    },
  };
}

export function renameLobbyOccupant(
  lobby: LobbyState,
  targetSeat: SeatIndex,
  rawNewName: string
): LobbyState {
  const occ = lobby.seats[targetSeat];
  if (occ.kind === "EMPTY") return lobby;

  const baseName = normalizeBasePlayerName(rawNewName);
  const updatedOcc: SeatOccupant =
    occ.kind === "HUMAN"
      ? { ...occ, baseName, displayName: baseName }
      : { ...occ, baseName, displayName: baseName };

  return recomputeLobbyDisplayNames({
    ...lobby,
    seats: {
      ...lobby.seats,
      [targetSeat]: updatedOcc,
    },
  });
}

function relocateOccupantToSeat(
  occ: SeatOccupant,
  targetSeat: SeatIndex
): SeatOccupant {
  if (occ.kind === "EMPTY") {
    return { kind: "EMPTY", seat: targetSeat };
  }
  if (occ.kind === "HUMAN") {
    return { ...occ, seat: targetSeat };
  }
  return {
    ...occ,
    seat: targetSeat,
    ...(occ.baseName === undefined
      ? { displayName: getDefaultCpuSeatName(targetSeat) }
      : {}),
  };
}

export function swapLobbySeats(
  lobby: LobbyState,
  seatA: SeatIndex,
  seatB: SeatIndex
): LobbyState {
  if (seatA === seatB) return lobby;

  const nextAtA = relocateOccupantToSeat(lobby.seats[seatB], seatA);
  const nextAtB = relocateOccupantToSeat(lobby.seats[seatA], seatB);
  const nextSeats = {
    ...lobby.seats,
    [seatA]: nextAtA,
    [seatB]: nextAtB,
  };

  const detectedHostSeat = SEATS.find((s) => {
    const o = nextSeats[s];
    return o.kind === "HUMAN" && o.isHost;
  });
  const nextHostSeat =
    detectedHostSeat ??
    (lobby.hostSeat === seatA
      ? seatB
      : lobby.hostSeat === seatB
        ? seatA
        : lobby.hostSeat);

  return recomputeLobbyDisplayNames({
    ...lobby,
    hostSeat: nextHostSeat,
    seats: nextSeats,
  });
}
