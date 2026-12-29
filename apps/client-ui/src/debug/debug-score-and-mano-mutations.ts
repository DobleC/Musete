import {
  getTeamOfSeat,
  orderSeatsByMano,
  type EngineDomainEvent,
  type HandShowdownSummary,
  type MatchState,
  type SeatIndex,
  type TeamId,
} from "@musete/mus-engine";
import type { DebugMutationOutcome } from "./debug-state-mutations.js";

/**
 * Adds or removes points for a player's partnership. Every 5 points on the
 * stones seat automatically convert into 1 amarraco via computePhysicalAmarracos.
 */
export function debugAddPointsToSeat(
  state: MatchState,
  seat: SeatIndex,
  deltaPoints: number
): DebugMutationOutcome {
  if (!Number.isFinite(deltaPoints) || deltaPoints === 0) {
    return { ok: false, message: "Indica una cantidad distinta de cero." };
  }

  const team = getTeamOfSeat(seat);
  const targetScore = state.config.targetScore;
  const nextScore = Math.max(
    0,
    Math.min(targetScore, state.scores[team] + Math.trunc(deltaPoints))
  );
  const nextScores = { ...state.scores, [team]: nextScore };

  if (
    nextScore >= targetScore &&
    state.hand &&
    state.phase !== "GAME_FINISHED" &&
    state.phase !== "MATCH_FINISHED"
  ) {
    const gamesToWinVaca = Math.ceil(state.config.gamesPerVaca / 2);
    const nextTeamGames = state.gamesWon[team] + 1;
    const nextGamesWon = { ...state.gamesWon, [team]: nextTeamGames };
    const matchWon = nextTeamGames >= gamesToWinVaca;
    const prevVacas = state.vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };
    const nextVacasWon = matchWon
      ? { ...prevVacas, [team]: prevVacas[team] + 1 }
      : prevVacas;

    const events: EngineDomainEvent[] = [
      { type: "GAME_WON", team, gameNumber: state.gameNumber },
      ...(matchWon ? [{ type: "MATCH_WON" as const, team }] : []),
      { type: "PHASE_CHANGED", from: state.phase, to: "GAME_FINISHED" },
    ];

    const showdown: HandShowdownSummary = {
      kind: "DEJADA_GAME_WIN",
      steps: [
        {
          lance: "GRANDE",
          winningTeam: team,
          winningSeat: seat,
          pointsAwarded: Math.abs(Math.trunc(deltaPoints)),
          reason: "Ajuste debug de tantos",
          gameClosedHere: true,
        },
      ],
      revealedHands: null,
      ordagoLance: null,
      gameWinnerTeam: team,
      preShowdownScores: nextScores,
    };

    return {
      ok: true,
      state: {
        ...state,
        phase: "GAME_FINISHED",
        scores: nextScores,
        gamesWon: nextGamesWon,
        vacasWon: nextVacasWon,
        matchWinnerTeam: matchWon ? team : null,
        hand: {
          ...state.hand,
          activeSeat: null,
          currentBetting: null,
          showdown,
        },
      },
      events,
    };
  }

  return {
    ok: true,
    state: { ...state, scores: nextScores },
    events: [],
  };
}

/**
 * Sets games won and vacas won for a partnership while keeping gameNumber consistent.
 */
export function debugSetTeamGamesAndVacas(
  state: MatchState,
  team: TeamId,
  gamesWonCount: number,
  vacasWonCount: number
): DebugMutationOutcome {
  const gamesToWinVaca = Math.ceil(state.config.gamesPerVaca / 2);
  const clampedGames = Math.max(0, Math.min(gamesToWinVaca, Math.trunc(gamesWonCount)));
  const clampedVacas = Math.max(0, Math.min(99, Math.trunc(vacasWonCount)));

  const nextGamesWon = { ...state.gamesWon, [team]: clampedGames };
  const prevVacas = state.vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };
  const nextVacasWon = { ...prevVacas, [team]: clampedVacas };
  const nextGameNumber = Math.max(1, nextGamesWon.TEAM_A + nextGamesWon.TEAM_B + 1);
  const nextMatchWinner: TeamId | null =
    nextGamesWon.TEAM_A >= gamesToWinVaca
      ? "TEAM_A"
      : nextGamesWon.TEAM_B >= gamesToWinVaca
        ? "TEAM_B"
        : null;

  return {
    ok: true,
    state: {
      ...state,
      gamesWon: nextGamesWon,
      vacasWon: nextVacasWon,
      gameNumber: nextGameNumber,
      matchWinnerTeam: nextMatchWinner,
    },
    events: [],
  };
}

/**
 * Sets `seat` as Mano (making the seat to their left Postre automatically).
 */
export function debugSetManoSeat(
  state: MatchState,
  seat: SeatIndex
): DebugMutationOutcome {
  const hand = state.hand;
  if (!hand) return { ok: false, message: "No hay mano activa." };

  const nextBetting =
    hand.currentBetting && hand.currentBetting.status === "NO_BET"
      ? (() => {
          const ordered = orderSeatsByMano(hand.currentBetting.eligibleSeats, seat);
          return {
            ...hand.currentBetting,
            eligibleSeats: ordered,
            activeSeat: ordered[0] ?? hand.currentBetting.activeSeat,
          };
        })()
      : hand.currentBetting;

  const nextActiveSeat =
    state.phase === "SPEAK_MUS"
      ? seat
      : nextBetting
        ? nextBetting.activeSeat
        : hand.activeSeat;

  return {
    ok: true,
    state: {
      ...state,
      nextInitialManoSeat: seat,
      hand: {
        ...hand,
        manoSeat: seat,
        activeSeat: nextActiveSeat,
        currentBetting: nextBetting,
        ...(state.phase === "SPEAK_MUS"
          ? { musResponses: { 0: null, 1: null, 2: null, 3: null } }
          : {}),
      },
    },
    events: [],
  };
}
