import {
  SEATS,
  applyGameAction,
  createMusDeck,
  evaluateHandPoints,
  evaluatePares,
  type Card,
  type CardId,
  type EngineDomainEvent,
  type GameAction,
  type MatchState,
  type PlayerHand,
  type SeatIndex,
  type SeatMap,
} from "@musete/mus-engine";

export {
  debugAddPointsToSeat,
  debugSetManoSeat,
  debugSetTeamGamesAndVacas,
} from "./debug-score-and-mano-mutations.js";

export type CardSlotIndex = 0 | 1 | 2 | 3;

export type DebugMutationOutcome =
  | {
      readonly ok: true;
      readonly state: MatchState;
      readonly events: readonly EngineDomainEvent[];
    }
  | {
      readonly ok: false;
      readonly message: string;
    };

const CARD_BY_ID: ReadonlyMap<CardId, Card> = new Map(
  createMusDeck().map((card) => [card.id, card])
);

function replaceSlot(hand: PlayerHand, slot: CardSlotIndex, card: Card): PlayerHand {
  const next: [Card, Card, Card, Card] = [hand[0], hand[1], hand[2], hand[3]];
  next[slot] = card;
  return next;
}

function recomputeDeclarationsIfPresent(
  state: MatchState,
  hands: SeatMap<PlayerHand>
): {
  readonly paresDeclarations: SeatMap<boolean> | null;
  readonly juegoDeclarations: SeatMap<boolean> | null;
} {
  const hand = state.hand;
  if (!hand) return { paresDeclarations: null, juegoDeclarations: null };

  const paresDeclarations = hand.paresDeclarations
    ? {
        0: evaluatePares(hands[0], state.config.deckMode).category !== "NONE",
        1: evaluatePares(hands[1], state.config.deckMode).category !== "NONE",
        2: evaluatePares(hands[2], state.config.deckMode).category !== "NONE",
        3: evaluatePares(hands[3], state.config.deckMode).category !== "NONE",
      }
    : null;

  const juegoDeclarations = hand.juegoDeclarations
    ? {
        0: evaluateHandPoints(hands[0], state.config).hasJuego,
        1: evaluateHandPoints(hands[1], state.config).hasJuego,
        2: evaluateHandPoints(hands[2], state.config).hasJuego,
        3: evaluateHandPoints(hands[3], state.config).hasJuego,
      }
    : null;

  return { paresDeclarations, juegoDeclarations };
}

/**
 * Replaces a single card slot for `seat` while preserving 40-card deck uniqueness:
 * swaps with another seat if already dealt, or exchanges with draw/discard piles.
 */
export function debugSetPlayerCard(
  state: MatchState,
  seat: SeatIndex,
  slot: CardSlotIndex,
  targetCardId: CardId
): DebugMutationOutcome {
  const hand = state.hand;
  if (!hand) return { ok: false, message: "No hay mano activa." };

  const targetCard = CARD_BY_ID.get(targetCardId);
  if (!targetCard) return { ok: false, message: "Carta no válida." };

  const oldCard = hand.hands[seat][slot];
  if (oldCard.id === targetCardId) {
    return { ok: true, state, events: [] };
  }

  let nextHands: Record<SeatIndex, PlayerHand> = {
    0: hand.hands[0],
    1: hand.hands[1],
    2: hand.hands[2],
    3: hand.hands[3],
  };

  let swappedFromSeat = false;
  for (const otherSeat of SEATS) {
    const otherHand = nextHands[otherSeat];
    const foundIdx = otherHand.findIndex((c) => c.id === targetCardId);
    if (foundIdx !== -1) {
      const otherSlot = foundIdx as CardSlotIndex;
      if (otherSeat === seat) {
        let updated = replaceSlot(otherHand, slot, targetCard);
        updated = replaceSlot(updated, otherSlot, oldCard);
        nextHands = { ...nextHands, [seat]: updated };
      } else {
        nextHands = {
          ...nextHands,
          [seat]: replaceSlot(nextHands[seat], slot, targetCard),
          [otherSeat]: replaceSlot(otherHand, otherSlot, oldCard),
        };
      }
      swappedFromSeat = true;
      break;
    }
  }

  let nextDrawPile = hand.drawPile;
  let nextPreviousDiscards = hand.previousDiscards;

  if (!swappedFromSeat) {
    nextHands = {
      ...nextHands,
      [seat]: replaceSlot(nextHands[seat], slot, targetCard),
    };
    const inDraw = hand.drawPile.some((c) => c.id === targetCardId);
    if (inDraw) {
      nextDrawPile = [...hand.drawPile.filter((c) => c.id !== targetCardId), oldCard];
    } else {
      nextPreviousDiscards = hand.previousDiscards.filter((c) => c.id !== targetCardId);
      nextDrawPile = [...hand.drawPile, oldCard];
    }
  }

  const { paresDeclarations, juegoDeclarations } = recomputeDeclarationsIfPresent(
    state,
    nextHands
  );

  return {
    ok: true,
    state: {
      ...state,
      hand: {
        ...hand,
        hands: nextHands,
        drawPile: nextDrawPile,
        previousDiscards: nextPreviousDiscards,
        paresDeclarations,
        juegoDeclarations,
        pendingDiscards: {
          ...hand.pendingDiscards,
          [seat]: null,
        },
      },
    },
    events: [],
  };
}

function redirectActiveSeatForDebug(
  state: MatchState,
  seat: SeatIndex
): MatchState | null {
  const hand = state.hand;
  if (!hand) return null;

  if (state.phase === "SPEAK_MUS") {
    return {
      ...state,
      hand: {
        ...hand,
        activeSeat: seat,
        musResponses: { ...hand.musResponses, [seat]: null },
      },
    };
  }

  if (hand.currentBetting && hand.currentBetting.eligibleSeats.includes(seat)) {
    return {
      ...state,
      hand: {
        ...hand,
        activeSeat: seat,
        currentBetting: { ...hand.currentBetting, activeSeat: seat },
      },
    };
  }

  return null;
}

/**
 * Forces a game action for any player. If it fails solely due to NOT_PLAYERS_TURN
 * in the current phase, redirects the turn to that seat and retries.
 */
export function debugForceSeatAction(
  state: MatchState,
  action: GameAction
): DebugMutationOutcome {
  const direct = applyGameAction(state, action);
  if (direct.ok) {
    return { ok: true, state: direct.state, events: direct.events };
  }

  if (direct.errorCode === "NOT_PLAYERS_TURN" && "seat" in action) {
    const redirected = redirectActiveSeatForDebug(state, action.seat);
    if (redirected) {
      const retry = applyGameAction(redirected, action);
      if (retry.ok) {
        return { ok: true, state: retry.state, events: retry.events };
      }
      return { ok: false, message: retry.message };
    }
  }

  return { ok: false, message: direct.message };
}
