import {
  SEATS,
  type EngineDomainEvent,
  type MatchPhase,
  type SeatIndex,
} from "@musete/mus-engine";
import type { PublicHandView, PublicPlayerView } from "@musete/shared-protocol";
import {
  getLatestSpeechDescriptorForSeat,
  type SpeechDescriptor,
} from "../components/table/table-helpers.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import {
  getLanceHeraldByPhase,
  resolveStandaloneHeraldPhase,
} from "./lance-herald-descriptors.js";
import {
  CHICA_VOICE_SETTLE_MS,
  LANCE_TRANSITION_PAUSE_MS,
  PERETE_BANNER_MS,
  PRE_SHOWDOWN_BEAT_MS,
  hasClosingVoiceBeforeDeclarations,
  hasJuegoDeclarationRound,
  hasParesDeclarationRound,
  scaleCenterNoticeDurationMs,
  scaleDurationMs,
} from "./presentation-timing.js";
import { appendBetResolutionBeats } from "./table-bet-resolution-beats.js";
import {
  appendOneByOneDeclarationRound,
  makeStep,
  omitLances,
  type StepBase,
} from "./table-declaration-beats.js";
import {
  HIDDEN_DECLARATIONS_MAP,
  isShowdownPhase,
  type CenterTransitionNotice,
  type ChoreographyStep,
} from "./table-presentation-types.js";

export { makeStep, type StepBase };

function buildClosingVoiceOverridesBeforeDeclarations(
  recentEvents: readonly EngineDomainEvent[],
  epoch: number
): Partial<Record<SeatIndex, SpeechDescriptor>> {
  const firstDeclIdx = recentEvents.findIndex(
    (ev) =>
      ev.type === "PARES_DECLARED" ||
      ev.type === "JUEGO_DECLARED" ||
      ev.type === "LANCE_OMITTED" ||
      ev.type === "PHASE_CHANGED"
  );
  const closingEvents =
    firstDeclIdx >= 0 ? recentEvents.slice(0, firstDeclIdx) : recentEvents;
  const overrides: Partial<Record<SeatIndex, SpeechDescriptor>> = {};
  for (const s of SEATS) {
    const desc = getLatestSpeechDescriptorForSeat(closingEvents, s, { epoch });
    if (desc) overrides[s] = desc;
  }
  return overrides;
}

export function appendTransitionBeats(
  steps: ChoreographyStep[],
  params: {
    readonly playerView: PublicPlayerView;
    readonly hand: PublicHandView;
    readonly recentEvents: readonly EngineDomainEvent[];
    readonly speed: AnimationSpeed;
    readonly epoch: number;
    readonly base: StepBase;
  }
): void {
  const { playerView, hand, recentEvents, speed, epoch, base } = params;

  const pereteEv = recentEvents.find((e) => e.type === "PERETE_FORCED_MUS");
  if (pereteEv) {
    const overrides: Partial<Record<SeatIndex, SpeechDescriptor>> = {};
    for (const s of pereteEv.seats) {
      overrides[s] = { text: "¡Perete!", tone: "ceremonial", key: `perete-${epoch}-${s}` };
    }
    steps.push(
      makeStep(base, {
        durationMs: scaleCenterNoticeDurationMs(PERETE_BANNER_MS, speed),
        centerNotice: {
          key: `perete-${epoch}`,
          title: "¡Perete en la mesa!",
          subtitle: "Habla primero quien lleva 4-5-6-7",
          tone: "terracotta",
        },
        speechOverrides: overrides,
        suppressEventSpeech: true,
        presentedActiveSeat: null,
      })
    );
  }

  const paresRound = hasParesDeclarationRound(recentEvents);
  const juegoRound = hasJuegoDeclarationRound(recentEvents);
  const hasClosingBetHold = appendBetResolutionBeats(steps, {
    playerView,
    hand,
    recentEvents,
    speed,
    epoch,
    base,
    paresRound,
    juegoRound,
  });

  if (!hasClosingBetHold && hasClosingVoiceBeforeDeclarations(recentEvents)) {
    const settleMs = scaleDurationMs(CHICA_VOICE_SETTLE_MS, speed);
    if (settleMs > 0) {
      const prevPhase: MatchPhase = paresRound ? "LANCE_CHICA" : "LANCE_PARES";
      steps.push(
        makeStep(base, {
          durationMs: settleMs,
          speechOverrides: buildClosingVoiceOverridesBeforeDeclarations(
            recentEvents,
            epoch
          ),
          suppressEventSpeech: true,
          presentedPhase: prevPhase,
          presentedActiveSeat: null,
          hideCurrentBetting: true,
          presentedParesDeclarations: paresRound
            ? HIDDEN_DECLARATIONS_MAP
            : (hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedJuegoDeclarations: HIDDEN_DECLARATIONS_MAP,
          presentedCompletedLances: omitLances(
            hand.completedLances,
            paresRound ? ["PARES", "JUEGO"] : ["JUEGO"]
          ),
        })
      );
    }
  }

  if (paresRound) {
    const omittedPares = recentEvents.find(
      (e): e is Extract<EngineDomainEvent, { readonly type: "LANCE_OMITTED" }> =>
        e.type === "LANCE_OMITTED" && e.lance === "PARES"
    );
    appendOneByOneDeclarationRound(steps, {
      base,
      hand,
      recentEvents,
      declKind: "PARES",
      omittedEvent: omittedPares,
      speed,
      epoch,
      omitIdx: 0,
      finalPhase: playerView.phase,
    });
  }

  if (juegoRound) {
    const omittedJuego = recentEvents.find(
      (e): e is Extract<EngineDomainEvent, { readonly type: "LANCE_OMITTED" }> =>
        e.type === "LANCE_OMITTED" && e.lance === "JUEGO"
    );
    appendOneByOneDeclarationRound(steps, {
      base,
      hand,
      recentEvents,
      declKind: "JUEGO",
      omittedEvent: omittedJuego,
      speed,
      epoch,
      omitIdx: 1,
      finalPhase: playerView.phase,
    });
  }

  const heraldPhase = resolveStandaloneHeraldPhase(recentEvents);
  if (
    heraldPhase !== null &&
    !(heraldPhase === "LANCE_PARES" && paresRound) &&
    !(heraldPhase === "LANCE_JUEGO" && juegoRound) &&
    !(heraldPhase === "LANCE_PUNTO" && juegoRound)
  ) {
    const descriptor = getLanceHeraldByPhase(heraldPhase);
    const totalMs = scaleCenterNoticeDurationMs(LANCE_TRANSITION_PAUSE_MS, speed);
    const notice: CenterTransitionNotice = {
      key: `herald-${epoch}-${descriptor.lance}`,
      title: descriptor.title,
      subtitle: descriptor.subtitle,
      tone: "brass",
      heraldLance: descriptor.lance,
    };

    if (heraldPhase === "LANCE_CHICA" && !hasClosingBetHold) {
      const settleMs = Math.min(totalMs, scaleDurationMs(CHICA_VOICE_SETTLE_MS, speed));
      const clearMs = Math.max(0, totalMs - settleMs);
      if (settleMs > 0) {
        steps.push(makeStep(base, { durationMs: settleMs, centerNotice: notice, suppressEventSpeech: false }));
      }
      if (clearMs > 0) {
        steps.push(makeStep(base, { durationMs: clearMs, centerNotice: notice, suppressEventSpeech: true }));
      }
    } else if (heraldPhase === "LANCE_CHICA") {
      steps.push(makeStep(base, { durationMs: totalMs, centerNotice: notice, suppressEventSpeech: true }));
    } else {
      steps.push(makeStep(base, { durationMs: totalMs, centerNotice: notice, suppressEventSpeech: false }));
    }
  }

  const enteredShowdownNow =
    base.holdShowdown &&
    recentEvents.some((e) => e.type === "PHASE_CHANGED" && isShowdownPhase(e.to));
  if (enteredShowdownNow && !paresRound && !juegoRound) {
    const isOrdago =
      playerView.phase === "ORDAGO_SHOWDOWN" ||
      hand.showdown?.kind === "ORDAGO_RESOLVED";
    steps.push(
      makeStep(base, {
        durationMs: scaleCenterNoticeDurationMs(PRE_SHOWDOWN_BEAT_MS, speed),
        centerNotice: isOrdago
          ? {
              key: `preshow-${epoch}`,
              title: "¡Órdago querido! Cartas arriba",
              subtitle: "Descubriendo las cuatro manos en la mesa",
              tone: "terracotta",
            }
          : {
              key: `preshow-${epoch}`,
              title: "Vamos al recuento de la mano",
              subtitle: "Se descubren las cartas por orden de lances",
              tone: "brass",
            },
        holdShowdown: true,
        revealRivalHands: true,
      })
    );
  } else if (enteredShowdownNow && steps.length > 0) {
    const lastIdx = steps.length - 1;
    const lastStep = steps[lastIdx];
    if (lastStep) {
      steps[lastIdx] = { ...lastStep, revealRivalHands: true };
    }
  }
}
