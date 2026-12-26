import {
  DEFAULT_ROOM_RULES,
  SEATS,
  chooseBotActionForSeat,
  getEligibleMusSpeakers,
  getPartnerSeat,
  type BotProfile,
  type GameAction,
  type MatchState,
  type RoomRulesConfig,
  type SeatIndex,
} from "@musete/mus-engine";
import {
  formatRoomPin,
  type AnimationSpeed,
  type LobbyState,
  type SeatOccupant,
} from "@musete/shared-protocol";
import {
  DEFAULT_PLAYER_NAME,
  getDefaultCpuSeatName,
  normalizeBasePlayerName,
  normalizeRoomName,
  recomputeLobbyDisplayNames,
} from "./host-lobby-names.js";
import {
  canHostStartMatch,
  countHumanSeats,
  hasAnyConnectedHuman,
  isLobbyReadyToStart,
  isSingleHumanWithThreeCpus,
} from "./lobby-seat-queries.js";

export {
  canHostStartMatch,
  countHumanSeats,
  hasAnyConnectedHuman,
  isLobbyReadyToStart,
  isSingleHumanWithThreeCpus,
};

/**
 * Exclusive window (15s) during which only the original `reconnectToken` (or exact matching
 * player name re-scanning QR) can reclaim a disconnected human seat in an active match,
 * preventing seat hijacking during transient mobile Wi-Fi drops.
 */
export const RECONNECT_TOKEN_GRACE_MS = 15_000;

export function generateReconnectToken(seat: SeatIndex): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `musete-s${seat}-${hex}`;
}

export function generateSecureRoomPin(): string {
  const buf = new Uint32Array(1);
  const limit = 0x100000000 - (0x100000000 % 9000);
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    const val = buf[0]!;
    if (val < limit) {
      return formatRoomPin(1000 + (val % 9000));
    }
  }
}

export function createInitialLobbyState(options: {
  roomName: string;
  pin: string;
  hostDisplayName: string;
  rules?: Partial<RoomRulesConfig>;
  fillWithBots?: boolean;
  defaultBotProfile?: BotProfile;
  animationSpeed?: AnimationSpeed;
}): LobbyState {
  const rules: RoomRulesConfig = {
    ...DEFAULT_ROOM_RULES,
    ...options.rules,
  };
  const profile = options.defaultBotProfile ?? "OPTIMA";
  const fillBots = options.fillWithBots ?? false;
  const hostBaseName = normalizeBasePlayerName(
    options.hostDisplayName || DEFAULT_PLAYER_NAME
  );

  const makeSeat = (seat: SeatIndex): SeatOccupant => {
    if (seat === 0) {
      return {
        kind: "HUMAN",
        seat: 0,
        baseName: hostBaseName,
        displayName: hostBaseName,
        connected: true,
        isHost: true,
      };
    }
    if (fillBots) {
      const seatProfile: BotProfile =
        options.defaultBotProfile ?? (seat === getPartnerSeat(0) ? "EXTREMA" : profile);
      return {
        kind: "BOT",
        seat,
        displayName: getDefaultCpuSeatName(seat),
        botProfile: seatProfile,
      };
    }
    return { kind: "EMPTY", seat };
  };

  return recomputeLobbyDisplayNames({
    roomName: normalizeRoomName(options.roomName),
    pin: options.pin,
    hostSeat: 0,
    rules,
    animationSpeed: options.animationSpeed ?? "NORMAL",
    seats: {
      0: makeSeat(0),
      1: makeSeat(1),
      2: makeSeat(2),
      3: makeSeat(3),
    },
  });
}

export function findAvailableSeatForJoin(
  lobby: LobbyState,
  preferredSeat?: SeatIndex
): SeatIndex | null {
  if (preferredSeat !== undefined && lobby.seats[preferredSeat].kind === "EMPTY") {
    return preferredSeat;
  }
  for (const s of SEATS) {
    if (lobby.seats[s].kind === "EMPTY") {
      return s;
    }
  }
  return null;
}

export function findDisconnectedHumanSeatForRejoin(
  lobby: LobbyState,
  displayName?: string,
  options?: {
    readonly disconnectedAtBySeat?: Readonly<Record<SeatIndex, number>>;
    readonly nowMs?: number;
    readonly isActiveMatch?: boolean;
  }
): SeatIndex | null {
  const rawTrimmed = displayName?.trim() ?? "";
  const normalizedTarget =
    rawTrimmed.length > 0 ? normalizeBasePlayerName(rawTrimmed).toLowerCase() : "";
  const nowMs = options?.nowMs ?? Date.now();
  const isActiveMatch = options?.isActiveMatch === true;
  const disconnectedAt = options?.disconnectedAtBySeat;

  let firstFallbackAfterGrace: SeatIndex | null = null;
  for (const s of SEATS) {
    const occ = lobby.seats[s];
    if (occ.kind === "HUMAN" && !occ.connected && s !== lobby.hostSeat) {
      const occBase = normalizeBasePlayerName(
        occ.baseName ?? occ.displayName
      ).toLowerCase();
      const nameMatches =
        normalizedTarget.length > 0 &&
        (occBase === normalizedTarget ||
          occ.displayName.toLowerCase() === normalizedTarget);
      if (nameMatches) {
        return s;
      }
      const discAt = disconnectedAt ? disconnectedAt[s] : 0;
      const withinGrace =
        isActiveMatch && discAt > 0 && nowMs - discAt < RECONNECT_TOKEN_GRACE_MS;
      if (!withinGrace && firstFallbackAfterGrace === null) {
        firstFallbackAfterGrace = s;
      }
    }
  }
  return firstFallbackAfterGrace;
}

export function createBotSeatOccupant(
  seat: SeatIndex,
  botProfile: BotProfile
): SeatOccupant {
  return {
    kind: "BOT",
    seat,
    displayName: getDefaultCpuSeatName(seat),
    botProfile,
  };
}

export function autoFillEmptySeatsWithCpus(
  lobby: LobbyState,
  defaultRivalProfile: BotProfile = "OPTIMA",
  defaultPartnerProfile: BotProfile = "EXTREMA"
): { readonly lobby: LobbyState; readonly filledSeats: readonly SeatIndex[] } {
  const filledSeats: SeatIndex[] = [];
  const nextSeats: Record<SeatIndex, SeatOccupant> = { ...lobby.seats };

  for (const s of SEATS) {
    if (lobby.seats[s].kind === "EMPTY") {
      const partnerOcc = lobby.seats[getPartnerSeat(s)];
      const profile =
        partnerOcc.kind === "HUMAN" ? defaultPartnerProfile : defaultRivalProfile;
      nextSeats[s] = createBotSeatOccupant(s, profile);
      filledSeats.push(s);
    }
  }

  if (filledSeats.length === 0) {
    return { lobby, filledSeats };
  }

  return {
    lobby: recomputeLobbyDisplayNames({
      ...lobby,
      seats: { 0: nextSeats[0], 1: nextSeats[1], 2: nextSeats[2], 3: nextSeats[3] },
    }),
    filledSeats,
  };
}

export function bindActionToCallerSeat(
  action: GameAction,
  callerSeat: SeatIndex
): GameAction {
  switch (action.type) {
    case "START_MATCH":
    case "CONTINUE_AFTER_SHOWDOWN":
      return action;
    case "SPEAK_MUS":
    case "SUBMIT_DISCARD":
    case "LANCE_PASO":
    case "LANCE_ENVIDO":
    case "LANCE_REENVIDO":
    case "LANCE_ORDAGO":
    case "LANCE_QUIERO":
    case "LANCE_NO_QUIERO":
    case "EMIT_SIGNAL":
    case "INTERCEPT_SIGNAL":
      return { ...action, seat: callerSeat };
  }
}

export function resolveNextSequentialBotAction(
  lobby: LobbyState,
  matchState: MatchState
): GameAction | null {
  const hand = matchState.hand;
  if (!hand) return null;

  const eligible =
    matchState.phase === "SPEAK_MUS"
      ? getEligibleMusSpeakers(
          hand.manoSeat,
          hand.musCorridoActive,
          hand.musResponses,
          hand.peretePrioritySeats
        )
      : [];

  const targetBotSeat =
    matchState.phase === "SPEAK_MUS"
      ? eligible.find((s) => {
          if (lobby.seats[s].kind !== "BOT") return false;
          if (hand.musCorridoActive) return true;
          const partnerSeat = getPartnerSeat(s);
          if (
            lobby.seats[partnerSeat].kind === "HUMAN" &&
            eligible.includes(partnerSeat) &&
            hand.musResponses[partnerSeat] === null &&
            matchState.lastSignal?.fromSeat !== partnerSeat
          ) {
            return false;
          }
          return true;
        }) ?? null
      : hand.activeSeat !== null && lobby.seats[hand.activeSeat].kind === "BOT"
        ? hand.activeSeat
        : null;

  if (targetBotSeat === null) return null;
  const occ = lobby.seats[targetBotSeat];
  if (occ.kind !== "BOT") return null;

  return chooseBotActionForSeat(matchState, targetBotSeat, occ.botProfile);
}
