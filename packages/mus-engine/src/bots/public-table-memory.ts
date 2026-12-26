import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { EngineDomainEvent } from "../types/actions.types.js";
import { SEATS, type LanceBettingState, type LanceId, type MatchPhase, type MatchState, type SeatIndex, type SeatMap, type SignalCode } from "../types/state.types.js";
import { getPartnerSeat, getTeamOfSeat } from "../core/turn-order.js";
import { getEffectiveRank } from "../evaluators/card-ranks.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";

export interface SeatBehaviorStats {
  readonly musOpportunities: number;
  readonly musCuts: number;
  readonly noBetOpportunities: number;
  readonly betOpens: number;
  readonly reenvidos: number;
  readonly ordagos: number;
  readonly defensesFaced: number;
  readonly foldsToBet: number;
  readonly showdownBetsObserved: number;
  readonly showdownLightBetsObserved: number;
}

export interface PosteriorSeatProfile {
  readonly cutRate: number;
  readonly aggrRate: number;
  readonly foldRate: number;
  readonly bluffRate: number;
  readonly sampleWeight: number;
}

export interface InterceptedRivalSignalRecord {
  readonly fromSeat: SeatIndex;
  readonly signal: SignalCode;
}

export interface PublicTableMemory {
  readonly viewerSeat: SeatIndex;
  readonly seats: SeatMap<SeatBehaviorStats>;
  readonly gameNumber: number;
  readonly handNumber: number;
  readonly discardRoundCount: number;
  readonly activeHandAttackers: Partial<Readonly<Record<LanceId, readonly SeatIndex[]>>>;
  readonly partnerSignalInRound: SignalCode | null;
  readonly interceptedRivalSignalInRound: InterceptedRivalSignalRecord | null;
  readonly ownSignalInterceptedInRound: boolean;
  readonly emittedSignalBySeatInRound: SeatMap<boolean>;
  readonly ownTeamSignalsEmitted: number;
  readonly ownTeamSignalsIntercepted: number;
}

export interface PublicMemoryInputSnapshot {
  readonly config: RoomRulesConfig;
  readonly phase: MatchPhase;
  readonly gameNumber: number;
  readonly handNumber: number;
  readonly discardRoundCount: number;
  readonly currentBetting: LanceBettingState | null;
  readonly legalRevealedHands: SeatMap<PlayerHand> | null;
  readonly publicSignalSeats?: readonly SeatIndex[] | undefined;
}

const EMPTY_STATS: SeatBehaviorStats = {
  musOpportunities: 0, musCuts: 0, noBetOpportunities: 0, betOpens: 0, reenvidos: 0,
  ordagos: 0, defensesFaced: 0, foldsToBet: 0, showdownBetsObserved: 0, showdownLightBetsObserved: 0,
};
const EMPTY_EMITTED: SeatMap<boolean> = { 0: false, 1: false, 2: false, 3: false };
const ORDERED_LANCES: readonly LanceId[] = ["GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO"];

function evaluateRevealedLanceStrength(hand: PlayerHand, lance: LanceId, config: RoomRulesConfig): number {
  const is4R = config.deckMode === "4_REYES";
  const ranks = hand.map((c) => getEffectiveRank(c, config.deckMode));
  if (lance === "GRANDE") {
    const k = ranks.filter((r) => r === 12).length;
    const cab = ranks.filter((r) => r === 11).length;
    if (is4R) return k >= 2 ? 0.90 : k === 1 ? (cab >= 1 ? 0.72 : 0.56) : cab >= 2 ? 0.52 : cab === 1 ? 0.34 : 0.12;
    return k >= 3 ? 0.95 : k === 2 ? (cab >= 1 ? 0.8 : 0.7) : k === 1 && cab >= 2 ? 0.55 : k === 1 ? 0.36 : 0.1;
  }
  if (lance === "CHICA") {
    const p = ranks.filter((r) => r === 1).length;
    const twos = ranks.filter((r) => r === 2).length;
    const low = ranks.filter((r) => r <= 4).length;
    if (is4R) return p >= 2 ? 0.90 : p === 1 ? (twos >= 1 || low >= 3 ? 0.72 : 0.54) : twos >= 2 ? 0.64 : twos === 1 && low >= 2 ? 0.46 : 0.14;
    return p >= 3 ? 0.95 : p === 2 ? (low >= 3 ? 0.8 : 0.68) : p === 1 && low >= 3 ? 0.5 : p === 1 ? 0.34 : 0.1;
  }
  if (lance === "PARES") {
    const pr = evaluatePares(hand, config.deckMode);
    if (pr.category === "DUPLES") return pr.primaryRank === 12 ? 0.96 : 0.85;
    if (pr.category === "MEDIAS") return pr.primaryRank >= 10 ? 0.80 : 0.68;
    if (pr.category !== "PAR") return 0;
    return is4R ? (pr.primaryRank >= 10 ? 0.66 : 0.48) : pr.primaryRank === 12 ? 0.56 : pr.primaryRank >= 10 ? 0.38 : 0.26;
  }
  const j = evaluateHandPoints(hand, config);
  if (lance === "JUEGO") return !j.hasJuego ? 0 : j.sum === 31 ? 0.95 : j.sum === 32 ? 0.82 : j.sum === 40 ? 0.70 : 0.46;
  const s = j.sum;
  return s === 30 ? 0.94 : s === 29 ? 0.82 : s === 28 ? 0.7 : s === 27 ? 0.56 : s >= 25 ? 0.38 : 0.16;
}

export function createInitialTableMemory(viewerSeat: SeatIndex): PublicTableMemory {
  return {
    viewerSeat,
    seats: { 0: EMPTY_STATS, 1: EMPTY_STATS, 2: EMPTY_STATS, 3: EMPTY_STATS },
    gameNumber: 1, handNumber: 0, discardRoundCount: 0, activeHandAttackers: {},
    partnerSignalInRound: null, interceptedRivalSignalInRound: null,
    ownSignalInterceptedInRound: false, emittedSignalBySeatInRound: EMPTY_EMITTED,
    ownTeamSignalsEmitted: 0, ownTeamSignalsIntercepted: 0,
  };
}

export function getPosteriorSeatProfile(
  memory: PublicTableMemory,
  seat: SeatIndex,
  fastAdapt = true
): PosteriorSeatProfile {
  const s = memory.seats[seat];
  const totalObs = s.musOpportunities + s.noBetOpportunities + s.defensesFaced + 2 * s.showdownBetsObserved;
  return {
    cutRate: (s.musCuts + 5 * 0.30) / (s.musOpportunities + 5),
    aggrRate: (s.betOpens + 6 * 0.32) / (s.noBetOpportunities + 6),
    foldRate: (s.foldsToBet + 6 * 0.74) / (s.defensesFaced + 6),
    bluffRate: (s.showdownLightBetsObserved + 4 * 0.12) / (s.showdownBetsObserved + 4),
    sampleWeight: totalObs / (totalObs + (fastAdapt ? 10 : 14)),
  };
}

export function recordPublicTransition(
  memory: PublicTableMemory,
  snapshot: PublicMemoryInputSnapshot,
  events: readonly EngineDomainEvent[]
): PublicTableMemory {
  const viewerTeam = getTeamOfSeat(memory.viewerSeat);
  const partnerSeat = getPartnerSeat(memory.viewerSeat);
  const seats: Record<SeatIndex, SeatBehaviorStats> = { ...memory.seats };
  let attackers: Partial<Record<LanceId, readonly SeatIndex[]>> = { ...memory.activeHandAttackers };
  let partnerSig = memory.partnerSignalInRound;
  let interceptedRival = memory.interceptedRivalSignalInRound;
  let ownIntercepted = memory.ownSignalInterceptedInRound;
  let emittedMap: Record<SeatIndex, boolean> = { ...memory.emittedSignalBySeatInRound };
  let teamEmitted = memory.ownTeamSignalsEmitted;
  let teamIntercepted = memory.ownTeamSignalsIntercepted;

  const patchSeat = (s: SeatIndex, patch: Partial<SeatBehaviorStats>): void => { seats[s] = { ...seats[s], ...patch }; };
  const resetRoundSignals = (): void => {
    partnerSig = null; interceptedRival = null; ownIntercepted = false;
    emittedMap = { 0: false, 1: false, 2: false, 3: false };
  };

  if (snapshot.gameNumber !== memory.gameNumber || snapshot.handNumber !== memory.handNumber) {
    if (snapshot.gameNumber === 1 && memory.gameNumber > 1) {
      const decay = 0.65;
      for (const s of SEATS) {
        const cur = seats[s];
        seats[s] = {
          musOpportunities: cur.musOpportunities * decay,
          musCuts: cur.musCuts * decay,
          noBetOpportunities: cur.noBetOpportunities * decay,
          betOpens: cur.betOpens * decay,
          defensesFaced: cur.defensesFaced * decay,
          foldsToBet: cur.foldsToBet * decay,
          reenvidos: cur.reenvidos * decay,
          ordagos: cur.ordagos * decay,
          showdownBetsObserved: cur.showdownBetsObserved * decay,
          showdownLightBetsObserved: cur.showdownLightBetsObserved * decay,
        };
      }
    }
    attackers = {}; resetRoundSignals();
  } else if (snapshot.discardRoundCount !== memory.discardRoundCount) resetRoundSignals();

  for (const ev of events) {
    if (ev.type === "HAND_DEALT") { attackers = {}; resetRoundSignals(); }
    else if (ev.type === "DISCARD_COMPLETED") resetRoundSignals();
    else if (ev.type === "MUS_SPOKEN") {
      const cur = seats[ev.seat];
      patchSeat(ev.seat, { musOpportunities: cur.musOpportunities + 1, musCuts: cur.musCuts + (ev.decision === "CORTAR_MUS" ? 1 : 0) });
    } else if (ev.type === "LANCE_PASO_SPOKEN") {
      patchSeat(ev.seat, { noBetOpportunities: seats[ev.seat].noBetOpportunities + 1 });
    } else if (ev.type === "BET_PLACED") {
      const prevAtt = attackers[ev.lance] ?? [];
      const isOpen = prevAtt.length === 0 && (snapshot.currentBetting?.lance !== ev.lance || snapshot.currentBetting.previousCommittedBet === 0);
      const cur = seats[ev.seat];
      const ordInc = ev.offer === "ORDAGO" ? 1 : 0;
      patchSeat(
        ev.seat,
        isOpen
          ? { noBetOpportunities: cur.noBetOpportunities + 1, betOpens: cur.betOpens + 1, ordagos: cur.ordagos + ordInc }
          : { defensesFaced: cur.defensesFaced + 1, reenvidos: cur.reenvidos + (1 - ordInc), ordagos: cur.ordagos + ordInc }
      );
      if (!prevAtt.includes(ev.seat)) attackers[ev.lance] = [...prevAtt, ev.seat];
    } else if (ev.type === "BET_RESPONSE") {
      const cur = seats[ev.seat];
      patchSeat(ev.seat, { defensesFaced: cur.defensesFaced + 1, foldsToBet: cur.foldsToBet + (ev.response === "NO_QUIERO" ? 1 : 0) });
    } else if (ev.type === "SIGNAL_EMITTED") {
      emittedMap[ev.fromSeat] = true;
      if (getTeamOfSeat(ev.fromSeat) === viewerTeam) {
        teamEmitted += 1;
        if (ev.fromSeat === partnerSeat) partnerSig = ev.signal;
      }
    } else if (ev.type === "SIGNAL_INTERCEPTED") {
      emittedMap[ev.fromSeat] = true;
      if (getTeamOfSeat(ev.fromSeat) !== viewerTeam) interceptedRival = { fromSeat: ev.fromSeat, signal: ev.signal };
      else { ownIntercepted = true; teamIntercepted += 1; }
    }
  }

  if (snapshot.publicSignalSeats) {
    for (const s of snapshot.publicSignalSeats) if (SEATS.includes(s)) emittedMap[s] = true;
  }

  const isLegalShowdown =
    (snapshot.phase === "HAND_SHOWDOWN" || snapshot.phase === "ORDAGO_SHOWDOWN") && snapshot.legalRevealedHands !== null;
  if (isLegalShowdown && snapshot.legalRevealedHands) {
    for (const lance of ORDERED_LANCES) {
      const lanceAttackers = attackers[lance];
      if (!lanceAttackers) continue;
      for (const s of lanceAttackers) {
        const strength = evaluateRevealedLanceStrength(snapshot.legalRevealedHands[s], lance, snapshot.config);
        const cur = seats[s];
        patchSeat(s, {
          showdownBetsObserved: cur.showdownBetsObserved + 1,
          showdownLightBetsObserved: cur.showdownLightBetsObserved + (strength < 0.33 ? 1 : 0),
        });
      }
    }
    attackers = {};
  }

  return {
    viewerSeat: memory.viewerSeat, seats,
    gameNumber: snapshot.gameNumber, handNumber: snapshot.handNumber, discardRoundCount: snapshot.discardRoundCount,
    activeHandAttackers: attackers, partnerSignalInRound: partnerSig,
    interceptedRivalSignalInRound: interceptedRival, ownSignalInterceptedInRound: ownIntercepted,
    emittedSignalBySeatInRound: emittedMap,
    ownTeamSignalsEmitted: teamEmitted, ownTeamSignalsIntercepted: teamIntercepted,
  };
}

/**
 * STRICT ANTI-CHEAT ADAPTER:
 * Extracts ONLY public fields from `MatchState` and strips opposing `SIGNAL_EMITTED`
 * payloads before `recordPublicTransition` ever inspects them.
 */
export function recordPublicMatchTransition(
  memory: PublicTableMemory,
  state: MatchState,
  rawEvents: readonly EngineDomainEvent[]
): PublicTableMemory {
  const viewerTeam = getTeamOfSeat(memory.viewerSeat);
  const sanitizedEvents: EngineDomainEvent[] = [];
  const publicSignalSeats: SeatIndex[] = [];

  for (const ev of rawEvents) {
    if (ev.type === "SIGNAL_EMITTED") {
      publicSignalSeats.push(ev.fromSeat);
      if (getTeamOfSeat(ev.fromSeat) === viewerTeam) sanitizedEvents.push(ev);
      continue;
    }
    sanitizedEvents.push(ev);
  }

  const revealed = state.hand?.showdown?.revealedHands ?? null;
  const isLegalShowdown = (state.phase === "HAND_SHOWDOWN" || state.phase === "ORDAGO_SHOWDOWN") && revealed !== null;

  return recordPublicTransition(
    memory,
    {
      config: state.config, phase: state.phase, gameNumber: state.gameNumber,
      handNumber: state.hand?.handNumber ?? memory.handNumber,
      discardRoundCount: state.hand?.discardRoundCount ?? 0,
      currentBetting: state.hand?.currentBetting ?? null,
      legalRevealedHands: isLegalShowdown ? revealed : null,
      publicSignalSeats,
    },
    sanitizedEvents
  );
}
