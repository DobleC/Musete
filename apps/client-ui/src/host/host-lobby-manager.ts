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
import type { AnimationSpeed, LobbyState, SeatOccupant } from "@musete/shared-protocol";
import {
  DEFAULT_PLAYER_NAME,
  getDefaultCpuSeatName,
  normalizeBasePlayerName,
  recomputeLobbyDisplayNames,
} from "./host-lobby-names.js";

export function generateReconnectToken(seat: SeatIndex): string {
  const randomPart = Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");
  return `musete-s${seat}-${randomPart}`;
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
    roomName: options.roomName.trim() || "Mesa Musete",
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
  displayName?: string
): SeatIndex | null {
  const normalizedTarget = normalizeBasePlayerName(displayName ?? "").toLowerCase();
  let firstDisconnected: SeatIndex | null = null;
  for (const s of SEATS) {
    const occ = lobby.seats[s];
    if (occ.kind === "HUMAN" && !occ.connected) {
      if (firstDisconnected === null) firstDisconnected = s;
      const occBase = normalizeBasePlayerName(
        occ.baseName ?? occ.displayName
      ).toLowerCase();
      if (
        normalizedTarget &&
        (occBase === normalizedTarget ||
          occ.displayName.toLowerCase() === normalizedTarget)
      ) {
        return s;
      }
    }
  }
  return firstDisconnected;
}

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
      seats: {
        0: nextSeats[0],
        1: nextSeats[1],
        2: nextSeats[2],
        3: nextSeats[3],
      },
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

export function resolveNextSequentialBotAction(
  lobby: LobbyState,
  matchState: MatchState
): GameAction | null {
  const hand = matchState.hand;
  if (!hand) return null;

  const targetBotSeat =
    matchState.phase === "SPEAK_MUS"
      ? getEligibleMusSpeakers(
          hand.manoSeat,
          hand.musCorridoActive,
          hand.musResponses,
          hand.peretePrioritySeats
        ).find((s) => lobby.seats[s].kind === "BOT") ?? null
      : hand.activeSeat !== null && lobby.seats[hand.activeSeat].kind === "BOT"
        ? hand.activeSeat
        : null;

  if (targetBotSeat === null) return null;
  const occ = lobby.seats[targetBotSeat];
  if (occ.kind !== "BOT") return null;
  return chooseBotActionForSeat(matchState, targetBotSeat, occ.botProfile);
}
