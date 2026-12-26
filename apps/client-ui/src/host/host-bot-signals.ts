import {
  SEATS,
  chooseBotActionForSeat,
  chooseBotDiscardForSeat,
  chooseBotSignalForSeat,
  createInitialTableMemory,
  getEligibleMusSpeakers,
  getPartnerSeat,
  getTeamOfSeat,
  recordPublicMatchTransition,
  shouldAttemptSignalInterception,
  type BotProfile,
  type EngineDomainEvent,
  type GameAction,
  type MatchState,
  type PublicTableMemory,
  type SeatIndex,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import type { CpuTurnScheduler } from "./cpu-turn-scheduler.js";

const schedulerTableMemories = new WeakMap<
  CpuTurnScheduler,
  Record<SeatIndex, PublicTableMemory>
>();

function sampleLiveRandomUnit(): number {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return (buf[0] ?? 0) / 0x1_0000_0000;
  }
  return Math.random();
}

function ensureSeatMemories(scheduler: CpuTurnScheduler): Record<SeatIndex, PublicTableMemory> {
  let existing = schedulerTableMemories.get(scheduler);
  if (!existing) {
    existing = {
      0: createInitialTableMemory(0),
      1: createInitialTableMemory(1),
      2: createInitialTableMemory(2),
      3: createInitialTableMemory(3),
    };
    schedulerTableMemories.set(scheduler, existing);
  }
  return existing;
}

export function getHostBotSeatMemory(
  scheduler: CpuTurnScheduler,
  seat: SeatIndex
): PublicTableMemory {
  return ensureSeatMemories(scheduler)[seat];
}

export function recordHostBotTableTransition(
  scheduler: CpuTurnScheduler,
  matchState: MatchState,
  recentEvents: readonly EngineDomainEvent[]
): Readonly<Record<SeatIndex, PublicTableMemory>> {
  const memories = ensureSeatMemories(scheduler);
  if (recentEvents.length > 0) {
    for (const seat of SEATS) {
      memories[seat] = recordPublicMatchTransition(memories[seat], matchState, recentEvents);
    }
  }
  return memories;
}

export function chooseMemoryAwareBotDiscard(
  state: MatchState,
  seat: SeatIndex,
  profile: BotProfile,
  seatMemory: PublicTableMemory
): Extract<GameAction, { type: "SUBMIT_DISCARD" }> | null {
  return chooseBotDiscardForSeat(state, seat, profile, undefined, {
    tableMemory: seatMemory,
  });
}

export function resolvePendingBotSignalInterception(
  lobby: LobbyState,
  state: MatchState,
  recentEvents: readonly EngineDomainEvent[],
  botThinkDelayMs: number | undefined,
  randomUnitFn: () => number = sampleLiveRandomUnit
): Extract<GameAction, { type: "INTERCEPT_SIGNAL" }> | null {
  if (
    botThinkDelayMs === 0 ||
    state.config.signalsMode !== "DIGITAL_TACTIL" ||
    !state.hand ||
    state.lastSignal === null ||
    state.lastSignal.interceptedBySeat !== null ||
    !recentEvents.some((ev) => ev.type === "SIGNAL_EMITTED")
  ) {
    return null;
  }

  const fromSeat = state.lastSignal.fromSeat;
  const opposingSeats: readonly SeatIndex[] = [
    ((fromSeat + 1) % 4) as SeatIndex,
    ((fromSeat + 3) % 4) as SeatIndex,
  ];

  for (const rivalSeat of opposingSeats) {
    const occ = lobby.seats[rivalSeat];
    if (occ.kind !== "BOT" || getTeamOfSeat(rivalSeat) === getTeamOfSeat(fromSeat)) continue;
    const caught = shouldAttemptSignalInterception({
      viewerSeat: rivalSeat,
      signalFromSeat: fromSeat,
      canIntercept: true,
      profile: occ.botProfile,
      randomUnit: randomUnitFn(),
    });
    if (caught) return { type: "INTERCEPT_SIGNAL", seat: rivalSeat };
  }

  return null;
}

export function shouldBotWaitForHumanPartnerInMus(
  botSeat: SeatIndex,
  lobby: LobbyState,
  state: MatchState,
  eligibleSpeakers: readonly SeatIndex[],
  seatMemory?: PublicTableMemory | null
): boolean {
  const hand = state.hand;
  if (!hand || state.phase !== "SPEAK_MUS" || hand.musCorridoActive) {
    return false;
  }
  const partnerSeat = getPartnerSeat(botSeat);
  if (lobby.seats[partnerSeat].kind !== "HUMAN") {
    return false;
  }
  if (
    !eligibleSpeakers.includes(partnerSeat) ||
    hand.musResponses[partnerSeat] !== null
  ) {
    return false;
  }
  const partnerHasSignaled =
    Boolean(seatMemory?.emittedSignalBySeatInRound[partnerSeat]) ||
    state.lastSignal?.fromSeat === partnerSeat;
  return !partnerHasSignaled;
}

export function resolveNextHostBotAction(
  lobby: LobbyState,
  state: MatchState,
  seatMemories: Readonly<Record<SeatIndex, PublicTableMemory>>,
  recentEvents: readonly EngineDomainEvent[],
  botThinkDelayMs: number | undefined,
  randomUnitFn?: () => number
): GameAction | null {
  const hand = state.hand;
  if (!hand) return null;

  const interceptAction = resolvePendingBotSignalInterception(
    lobby, state, recentEvents, botThinkDelayMs, randomUnitFn
  );
  if (interceptAction) return interceptAction;

  let targetBotSeat: SeatIndex | null = null;
  if (state.phase === "SPEAK_MUS") {
    const eligible = getEligibleMusSpeakers(
      hand.manoSeat,
      hand.musCorridoActive,
      hand.musResponses,
      hand.peretePrioritySeats
    );
    targetBotSeat =
      eligible.find(
        (s) =>
          lobby.seats[s].kind === "BOT" &&
          !shouldBotWaitForHumanPartnerInMus(
            s,
            lobby,
            state,
            eligible,
            seatMemories[s]
          )
      ) ?? null;
  } else if (
    hand.activeSeat !== null &&
    lobby.seats[hand.activeSeat].kind === "BOT"
  ) {
    targetBotSeat = hand.activeSeat;
  }

  if (targetBotSeat === null) return null;
  const occ = lobby.seats[targetBotSeat];
  if (occ.kind !== "BOT") return null;

  const seatMemory = seatMemories[targetBotSeat];
  if (
    botThinkDelayMs !== 0 &&
    state.phase === "SPEAK_MUS" &&
    state.config.signalsMode === "DIGITAL_TACTIL" &&
    !hand.signalsProhibited &&
    !hand.musCorridoActive
  ) {
    const signalAction = chooseBotSignalForSeat(state, targetBotSeat, occ.botProfile, seatMemory);
    if (signalAction) return signalAction;
  }

  return chooseBotActionForSeat(state, targetBotSeat, occ.botProfile, undefined, {
    tableMemory: seatMemory,
  });
}
