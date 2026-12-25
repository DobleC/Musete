import type { EngineDomainEvent } from "../types/actions.types.js";
import type {
  HandShowdownSummary,
  LanceId,
  MatchState,
  SettlementStep,
  TeamId,
} from "../types/state.types.js";
import {
  computeSingleLanceSettlement,
  evaluateLanceNaturalWinner,
} from "./lance-settlement-calc.js";

function computeGameWinTransition(
  state: MatchState,
  winnerTeam: TeamId
): {
  readonly nextGamesWon: Record<TeamId, number>;
  readonly nextVacasWon: Record<TeamId, number>;
  readonly matchWon: boolean;
} {
  const gamesToWinVaca = Math.ceil(state.config.gamesPerVaca / 2);
  const nextGamesWonCount = state.gamesWon[winnerTeam] + 1;
  const nextGamesWon = { ...state.gamesWon, [winnerTeam]: nextGamesWonCount };
  const matchWon = nextGamesWonCount >= gamesToWinVaca;
  const prevVacas = state.vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };
  const nextVacasWon = matchWon
    ? { ...prevVacas, [winnerTeam]: prevVacas[winnerTeam] + 1 }
    : prevVacas;
  return { nextGamesWon, nextVacasWon, matchWon };
}

/**
 * Applies immediate points from a Dejada ("No Quiero") during an active hand.
 */
export function applyImmediateDejadaPoints(
  state: MatchState,
  lance: LanceId,
  winnerTeam: TeamId,
  points: number,
  events: EngineDomainEvent[],
  wasOrdago = false
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  events.push({
    type: "DEJADA_AWARDED",
    lance,
    team: winnerTeam,
    points,
    ...(wasOrdago ? { wasOrdago: true } : {}),
  });

  const updatedScore = Math.min(
    state.config.targetScore,
    state.scores[winnerTeam] + points
  );
  const nextScores = { ...state.scores, [winnerTeam]: updatedScore };

  if (updatedScore < state.config.targetScore) {
    return { ...state, scores: nextScores };
  }

  const { nextGamesWon, nextVacasWon, matchWon } = computeGameWinTransition(
    state,
    winnerTeam
  );

  events.push({ type: "GAME_WON", team: winnerTeam, gameNumber: state.gameNumber });
  if (matchWon) events.push({ type: "MATCH_WON", team: winnerTeam });
  events.push({ type: "PHASE_CHANGED", from: state.phase, to: "GAME_FINISHED" });

  const showdown: HandShowdownSummary = {
    kind: "DEJADA_GAME_WIN",
    steps: [
      {
        lance,
        winningTeam: winnerTeam,
        winningSeat: null,
        pointsAwarded: points,
        reason: wasOrdago
          ? `Órdago no querido (+${Math.max(1, points)})`
          : points >= 2
            ? `Reenvite no querido (+${points})`
            : "No se quiso (+1)",
        gameClosedHere: true,
      },
    ],
    revealedHands: null,
    ordagoLance: null,
    gameWinnerTeam: winnerTeam,
    preShowdownScores: nextScores,
  };

  return {
    ...state,
    phase: "GAME_FINISHED",
    scores: nextScores,
    gamesWon: nextGamesWon,
    vacasWon: nextVacasWon,
    matchWinnerTeam: matchWon ? winnerTeam : null,
    hand: { ...hand, activeSeat: null, currentBetting: null, showdown },
  };
}

/**
 * Resolves an accepted Órdago ("Quiero") immediately for the active lance.
 */
export function resolveOrdagoShowdown(
  state: MatchState,
  lance: LanceId,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const winnerInfo = evaluateLanceNaturalWinner(lance, state);
  if (!winnerInfo) {
    throw new Error(`Cannot resolve Ordago on lance ${lance} with no eligible winner`);
  }

  const { winnerTeam, winnerSeat } = winnerInfo;
  const nextScores = { ...state.scores, [winnerTeam]: state.config.targetScore };
  const { nextGamesWon, nextVacasWon, matchWon } = computeGameWinTransition(
    state,
    winnerTeam
  );

  events.push({ type: "GAME_WON", team: winnerTeam, gameNumber: state.gameNumber });
  if (matchWon) events.push({ type: "MATCH_WON", team: winnerTeam });
  events.push({ type: "PHASE_CHANGED", from: state.phase, to: "ORDAGO_SHOWDOWN" });

  const showdown: HandShowdownSummary = {
    kind: "ORDAGO_RESOLVED",
    steps: [
      {
        lance,
        winningTeam: winnerTeam,
        winningSeat: winnerSeat,
        pointsAwarded: state.config.targetScore - state.scores[winnerTeam],
        reason: `Órdago aceptado a ${lance}`,
        gameClosedHere: true,
      },
    ],
    revealedHands: hand.hands,
    ordagoLance: lance,
    gameWinnerTeam: winnerTeam,
    preShowdownScores: { ...state.scores },
  };

  return {
    ...state,
    phase: "ORDAGO_SHOWDOWN",
    scores: nextScores,
    gamesWon: nextGamesWon,
    vacasWon: nextVacasWon,
    matchWinnerTeam: matchWon ? winnerTeam : null,
    hand: { ...hand, activeSeat: null, currentBetting: null, showdown },
  };
}

/**
 * Settles the finished hand in strict order: GRANDE -> CHICA -> PARES -> JUEGO/PUNTO.
 */
export function settleHandShowdown(
  state: MatchState,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const fourthLance: LanceId =
    hand.completedLances.PUNTO ||
    hand.completedLances.JUEGO?.resolution === "SKIPPED"
      ? "PUNTO"
      : "JUEGO";
  const orderedLances: readonly LanceId[] = ["GRANDE", "CHICA", "PARES", fourthLance];

  let runningScores = { ...state.scores };
  const steps: SettlementStep[] = [];
  let gameWinnerTeam: TeamId | null = null;

  for (const lance of orderedLances) {
    const record = hand.completedLances[lance];
    if (!record) continue;

    const item = computeSingleLanceSettlement(lance, record, state);
    const totalStepPoints = item.points + record.dejadaPointsAwarded;
    if (!item.winningTeam || totalStepPoints === 0) {
      steps.push({
        lance,
        winningTeam: item.winningTeam,
        winningSeat: item.winningSeat,
        pointsAwarded: 0,
        reason: item.reason,
        gameClosedHere: false,
      });
      continue;
    }

    const updated = Math.min(
      state.config.targetScore,
      runningScores[item.winningTeam] + item.points
    );
    const closedHere = item.points > 0 && updated >= state.config.targetScore;
    runningScores = { ...runningScores, [item.winningTeam]: updated };

    steps.push({
      lance,
      winningTeam: item.winningTeam,
      winningSeat: item.winningSeat,
      pointsAwarded: totalStepPoints,
      reason: item.reason,
      gameClosedHere: closedHere,
    });

    if (closedHere) {
      gameWinnerTeam = item.winningTeam;
      break;
    }
  }

  let nextGamesWon = state.gamesWon;
  let nextVacasWon = state.vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };
  let matchWinnerTeam = state.matchWinnerTeam;

  if (gameWinnerTeam) {
    const winInfo = computeGameWinTransition(state, gameWinnerTeam);
    nextGamesWon = winInfo.nextGamesWon;
    nextVacasWon = winInfo.nextVacasWon;
    events.push({ type: "GAME_WON", team: gameWinnerTeam, gameNumber: state.gameNumber });
    if (winInfo.matchWon) {
      matchWinnerTeam = gameWinnerTeam;
      events.push({ type: "MATCH_WON", team: gameWinnerTeam });
    }
  }

  events.push({ type: "PHASE_CHANGED", from: state.phase, to: "HAND_SHOWDOWN" });

  return {
    ...state,
    phase: "HAND_SHOWDOWN",
    scores: runningScores,
    gamesWon: nextGamesWon,
    vacasWon: nextVacasWon,
    matchWinnerTeam,
    hand: {
      ...hand,
      activeSeat: null,
      currentBetting: null,
      showdown: {
        kind: "NORMAL_SETTLEMENT",
        steps,
        revealedHands: hand.hands,
        ordagoLance: null,
        gameWinnerTeam,
        preShowdownScores: { ...state.scores },
      },
    },
  };
}
