import type {
  CompletedLanceRecord,
  LanceId,
  MatchState,
  SeatIndex,
  TeamId,
} from "../types/state.types.js";
import { findChicaWinner, findGrandeWinner } from "../evaluators/grande-chica.js";
import { calculateTeamParesBonus, findParesWinner } from "../evaluators/pares.js";
import {
  calculateTeamJuegoBonus,
  findJuegoWinner,
  findPuntoWinner,
} from "../evaluators/juego-punto.js";

export function evaluateLanceNaturalWinner(
  lance: LanceId,
  state: MatchState
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } | null {
  const hand = state.hand;
  if (!hand) return null;
  switch (lance) {
    case "GRANDE":
      return findGrandeWinner(hand.hands, hand.manoSeat, state.config.deckMode);
    case "CHICA":
      return findChicaWinner(hand.hands, hand.manoSeat, state.config.deckMode);
    case "PARES":
      return findParesWinner(hand.hands, hand.manoSeat, state.config.deckMode);
    case "JUEGO":
      return findJuegoWinner(hand.hands, hand.manoSeat, state.config);
    case "PUNTO":
      return findPuntoWinner(hand.hands, hand.manoSeat, state.config);
  }
}

function formatDejadaReasonPrefix(
  dejadaPoints: number,
  wasOrdago = false
): string {
  if (wasOrdago) {
    return `Órdago no querido (+${Math.max(1, dejadaPoints)})`;
  }
  return dejadaPoints >= 2
    ? `Reenvite no querido (+${dejadaPoints})`
    : `No se quiso (+${Math.max(1, dejadaPoints)})`;
}

export function computeSingleLanceSettlement(
  lance: LanceId,
  record: CompletedLanceRecord,
  state: MatchState
): {
  readonly winningTeam: TeamId | null;
  readonly winningSeat: SeatIndex | null;
  readonly points: number;
  readonly reason: string;
} {
  const hand = state.hand;
  if (!hand || record.resolution === "SKIPPED") {
    return { winningTeam: null, winningSeat: null, points: 0, reason: "Sin jugada" };
  }

  if (lance === "GRANDE" || lance === "CHICA") {
    if (record.resolution === "DEJADA") {
      return {
        winningTeam: record.dejadaWinnerTeam,
        winningSeat: null,
        points: 0,
        reason: formatDejadaReasonPrefix(
          record.dejadaPointsAwarded,
          record.dejadaWasOrdago
        ),
      };
    }
    const win = evaluateLanceNaturalWinner(lance, state);
    if (!win) return { winningTeam: null, winningSeat: null, points: 0, reason: "Sin ganador" };
    const pts = record.resolution === "PASS" ? 1 : record.committedBet;
    const reason = record.resolution === "PASS" ? "En paso (+1)" : `Envite querido (+${pts})`;
    return { winningTeam: win.winnerTeam, winningSeat: win.winnerSeat, points: pts, reason };
  }

  if (lance === "PARES") {
    if (record.resolution === "DEJADA" && record.dejadaWinnerTeam) {
      const bonus = calculateTeamParesBonus(hand.hands, record.dejadaWinnerTeam, state.config.deckMode);
      return {
        winningTeam: record.dejadaWinnerTeam,
        winningSeat: null,
        points: bonus,
        reason: `${formatDejadaReasonPrefix(record.dejadaPointsAwarded, record.dejadaWasOrdago)} + Pares (${bonus})`,
      };
    }
    const win = findParesWinner(hand.hands, hand.manoSeat, state.config.deckMode);
    if (!win) return { winningTeam: null, winningSeat: null, points: 0, reason: "Sin Pares" };
    const bonus = calculateTeamParesBonus(hand.hands, win.winnerTeam, state.config.deckMode);
    const total = record.committedBet + bonus;
    const reason =
      record.resolution === "PASS"
        ? `En paso (+${bonus})`
        : record.committedBet > 0
          ? `Apuesta (${record.committedBet}) + Pares (${bonus})`
          : `Pares sin rival (+${bonus})`;
    return {
      winningTeam: win.winnerTeam,
      winningSeat: win.winnerSeat,
      points: total,
      reason,
    };
  }

  if (lance === "JUEGO") {
    if (record.resolution === "DEJADA" && record.dejadaWinnerTeam) {
      const bonus = calculateTeamJuegoBonus(hand.hands, record.dejadaWinnerTeam, state.config);
      return {
        winningTeam: record.dejadaWinnerTeam,
        winningSeat: null,
        points: bonus,
        reason: `${formatDejadaReasonPrefix(record.dejadaPointsAwarded, record.dejadaWasOrdago)} + Juego (${bonus})`,
      };
    }
    const win = findJuegoWinner(hand.hands, hand.manoSeat, state.config);
    if (!win) return { winningTeam: null, winningSeat: null, points: 0, reason: "Sin Juego" };
    const bonus = calculateTeamJuegoBonus(hand.hands, win.winnerTeam, state.config);
    const total = record.committedBet + bonus;
    const reason =
      record.resolution === "PASS"
        ? `En paso (+${bonus})`
        : record.committedBet > 0
          ? `Apuesta (${record.committedBet}) + Juego (${bonus})`
          : `Juego sin rival (+${bonus})`;
    return {
      winningTeam: win.winnerTeam,
      winningSeat: win.winnerSeat,
      points: total,
      reason,
    };
  }

  if (record.resolution === "DEJADA" && record.dejadaWinnerTeam) {
    return {
      winningTeam: record.dejadaWinnerTeam,
      winningSeat: null,
      points: 1,
      reason: `${formatDejadaReasonPrefix(record.dejadaPointsAwarded, record.dejadaWasOrdago)} + Punto (1)`,
    };
  }
  const win = findPuntoWinner(hand.hands, hand.manoSeat, state.config);
  const total = 1 + record.committedBet;
  return {
    winningTeam: win.winnerTeam,
    winningSeat: win.winnerSeat,
    points: total,
    reason: record.committedBet > 0 ? `Apuesta (${record.committedBet}) + Punto (1)` : "En paso (+1)",
  };
}
