import {
  SEATS,
  applyGameAction,
  type EngineDomainEvent,
  type MatchState,
  type SeatIndex,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { computeCpuChoreographyHoldMs } from "../presentation/presentation-timing.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import type { CpuTurnScheduler } from "./cpu-turn-scheduler.js";
import {
  chooseMemoryAwareBotDiscard,
  getHostBotSeatMemory,
  recordHostBotTableTransition,
  resolveNextHostBotAction,
} from "./host-bot-signals.js";
import { hasAnyConnectedHuman } from "./host-lobby-manager.js";

export interface BotCoordinationContext {
  readonly isDisposed: () => boolean;
  readonly getLobby: () => LobbyState;
  readonly getMatchState: () => MatchState;
  readonly getAnimationSpeed: () => AnimationSpeed;
  readonly botThinkDelayMs: number | undefined;
  readonly cpuScheduler: CpuTurnScheduler;
  readonly onCommitTransition: (
    nextState: MatchState,
    events: readonly EngineDomainEvent[]
  ) => void;
}

function executeScheduledBotDiscard(
  ctx: BotCoordinationContext,
  seat: SeatIndex
): void {
  const matchState = ctx.getMatchState();
  if (ctx.isDisposed() || matchState.phase !== "DISCARD") return;
  const seatOcc = ctx.getLobby().seats[seat];
  if (seatOcc.kind !== "BOT") return;
  const seatMemory = getHostBotSeatMemory(ctx.cpuScheduler, seat);
  const action = chooseMemoryAwareBotDiscard(
    matchState,
    seat,
    seatOcc.botProfile,
    seatMemory
  );
  if (!action) return;
  const res = applyGameAction(matchState, action);
  if (res.ok) ctx.onCommitTransition(res.state, res.events);
}

/**
 * Sincroniza los temporizadores de CPUs (memoria pública de mesa, señas, caza,
 * descarte paralelo o turno secuencial) respetando la coreografía visual activa.
 */
export function scheduleHostBotTurns(
  ctx: BotCoordinationContext,
  recentEvents: readonly EngineDomainEvent[] = []
): void {
  const matchState = ctx.getMatchState();
  const lobby = ctx.getLobby();
  const hand = matchState.hand;

  const seatMemories = recordHostBotTableTransition(
    ctx.cpuScheduler,
    matchState,
    recentEvents
  );

  if (ctx.isDisposed() || !hand || !hasAnyConnectedHuman(lobby)) {
    ctx.cpuScheduler.cancel();
    return;
  }

  const speed = ctx.getAnimationSpeed();
  const holdMs =
    ctx.botThinkDelayMs === 0
      ? 0
      : computeCpuChoreographyHoldMs(recentEvents, speed, hand.musCorridoActive);

  if (matchState.phase === "DISCARD") {
    if (
      recentEvents.some(
        (ev) => ev.type === "HAND_DEALT" || ev.type === "DISCARD_COMPLETED"
      )
    ) {
      ctx.cpuScheduler.cancel();
    } else {
      ctx.cpuScheduler.cancelSequential();
    }

    for (const seat of SEATS) {
      const liveState = ctx.getMatchState();
      const liveHand = liveState.hand;
      if (ctx.isDisposed() || liveState.phase !== "DISCARD" || !liveHand) break;
      if (
        ctx.getLobby().seats[seat].kind === "BOT" &&
        liveHand.pendingDiscards[seat] === null &&
        !ctx.cpuScheduler.hasSeatTimer(seat)
      ) {
        ctx.cpuScheduler.scheduleSeatDiscard(
          seat,
          holdMs,
          () => executeScheduledBotDiscard(ctx, seat),
          speed
        );
      }
    }
    return;
  }

  ctx.cpuScheduler.cancel();
  const botAction = resolveNextHostBotAction(
    lobby,
    matchState,
    seatMemories,
    recentEvents,
    ctx.botThinkDelayMs
  );
  if (!botAction) return;

  ctx.cpuScheduler.scheduleAction(
    botAction,
    matchState,
    () => {
      if (ctx.isDisposed()) return;
      const res = applyGameAction(ctx.getMatchState(), botAction);
      if (res.ok) {
        ctx.onCommitTransition(res.state, res.events);
      } else {
        scheduleHostBotTurns(ctx, []);
      }
    },
    holdMs,
    speed
  );
}
