import {
  SEATS,
  computePhysicalAmarracos,
  getTeamOfSeat,
  type EngineDomainEvent,
  type HandState,
  type MatchState,
  type PhysicalAmarracosState,
  type SeatIndex,
  type SeatMap,
} from "@musete/mus-engine";
import type {
  ProjectedSignalView,
  PublicHandView,
  PublicPlayerView,
  PublicSeatStatus,
} from "../schemas/public-view.schema.js";

function buildSeatStatuses(
  state: MatchState,
  hand: HandState
): SeatMap<PublicSeatStatus> {
  const map = {} as Record<SeatIndex, PublicSeatStatus>;
  for (const s of SEATS) {
    const pending = hand.pendingDiscards[s];
    const cardCount =
      state.phase === "DISCARD" && pending !== null
        ? Math.max(0, hand.hands[s].length - pending.length)
        : hand.hands[s].length;
    map[s] = {
      cardCount,
      musDecision: hand.musResponses[s],
      pendingDiscardCount: pending ? pending.length : null,
    };
  }
  return map;
}

function projectSignalForViewer(
  state: MatchState,
  viewerSeat: SeatIndex
): ProjectedSignalView | null {
  const sig = state.lastSignal;
  if (!sig) return null;

  const sameTeam = getTeamOfSeat(viewerSeat) === getTeamOfSeat(sig.fromSeat);
  const isIntercepted = sig.interceptedBySeat !== null;
  const isInterceptablePhase =
    state.phase !== "LOBBY" &&
    state.phase !== "HAND_SHOWDOWN" &&
    state.phase !== "ORDAGO_SHOWDOWN" &&
    state.phase !== "GAME_FINISHED" &&
    state.phase !== "MATCH_FINISHED";

  return {
    fromSeat: sig.fromSeat,
    signal: sameTeam || isIntercepted ? sig.signal : null,
    canIntercept: isInterceptablePhase && !sameTeam && !isIntercepted,
    interceptedBySeat: sig.interceptedBySeat,
  };
}

/**
 * CRITICAL ANTI-CHEAT SECURITY BARRIER:
 * Strips `rngSeed`, `rngState`, `drawPile` cards, `previousDiscards` cards, rival private `hands`,
 * rival `pendingDiscards` card IDs, and un-intercepted rival team signals before transmission.
 */
export function projectPlayerView(
  state: MatchState,
  viewerSeat: SeatIndex,
  precomputedAmarracos?: PhysicalAmarracosState
): PublicPlayerView {
  let projectedHand: PublicHandView | null = null;

  if (state.hand) {
    const h = state.hand;
    const isLegalShowdown =
      state.phase === "HAND_SHOWDOWN" ||
      state.phase === "ORDAGO_SHOWDOWN" ||
      state.phase === "MATCH_FINISHED";

    projectedHand = {
      handNumber: h.handNumber,
      manoSeat: h.manoSeat,
      musCorridoActive: h.musCorridoActive,
      signalsProhibited: h.signalsProhibited,
      discardRoundCount: h.discardRoundCount,
      peretePrioritySeats: h.peretePrioritySeats ?? [],
      pereteForcedMus: h.pereteForcedMus === true,
      activeSeat: h.activeSeat,
      drawPileCount: h.drawPile.length,
      previousDiscardsCount: h.previousDiscards.length,
      myHand: h.hands[viewerSeat],
      myPendingDiscardIds: h.pendingDiscards[viewerSeat],
      seatStatuses: buildSeatStatuses(state, h),
      paresDeclarations: h.paresDeclarations,
      juegoDeclarations: h.juegoDeclarations,
      currentBetting: h.currentBetting,
      completedLances: h.completedLances,
      showdown: h.showdown
        ? {
            ...h.showdown,
            revealedHands: isLegalShowdown ? h.showdown.revealedHands : null,
          }
        : null,
    };
  }

  const vacasWon =
    state.vacasWon ??
    (state.matchWinnerTeam
      ? {
          TEAM_A: state.matchWinnerTeam === "TEAM_A" ? 1 : 0,
          TEAM_B: state.matchWinnerTeam === "TEAM_B" ? 1 : 0,
        }
      : { TEAM_A: 0, TEAM_B: 0 });

  return {
    viewerSeat,
    config: state.config,
    phase: state.phase,
    gameNumber: state.gameNumber,
    scores: state.scores,
    physicalAmarracos:
      precomputedAmarracos ??
      computePhysicalAmarracos(state.scores, state.config.targetScore),
    gamesWon: state.gamesWon,
    vacasWon,
    matchWinnerTeam: state.matchWinnerTeam,
    hand: projectedHand,
    visibleSignal: projectSignalForViewer(state, viewerSeat),
  };
}

/**
 * Filters domain events for a specific seat so `SIGNAL_EMITTED` never leaks
 * the secret `signal` enum value to opposing team sockets prior to interception.
 */
export function sanitizeEventsForSeat(
  events: readonly EngineDomainEvent[],
  viewerSeat: SeatIndex
): EngineDomainEvent[] {
  return events.filter((ev) => {
    if (ev.type !== "SIGNAL_EMITTED") return true;
    return getTeamOfSeat(ev.fromSeat) === getTeamOfSeat(viewerSeat);
  });
}
