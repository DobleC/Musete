import type { EngineDomainEvent } from "@musete/mus-engine";
import type { PublicHandView, PublicPlayerView } from "@musete/shared-protocol";
import { formatLanceName } from "../components/table/table-helpers.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import {
  lanceIdToPhase,
  lancesToHideDuringQuieroHold,
} from "./lance-herald-descriptors.js";
import {
  FIRST_NO_QUIERO_BEAT_MS,
  NO_QUIERO_HOLD_MS,
  PASO_CLOSED_HOLD_MS,
  QUIERO_ACCEPTED_HOLD_MS,
  hasFirstDefenderNoQuieroOnly,
  scaleCenterNoticeDurationMs,
  scaleDurationMs,
} from "./presentation-timing.js";
import { makeStep, omitLances, type StepBase } from "./table-declaration-beats.js";
import {
  HIDDEN_DECLARATIONS_MAP,
  type ChoreographyStep,
} from "./table-presentation-types.js";

/**
 * Appends confirmation pause steps for accepted bets (`QUIERO`), declined bets/raises
 * (`DEJADA_AWARDED`), or first-defender declines (`NO_QUIERO` passing turn to partner).
 * Returns `true` if a full lance-closing `QUIERO` or `DEJADA` hold step was added.
 */
export function appendBetResolutionBeats(
  steps: ChoreographyStep[],
  params: {
    readonly playerView: PublicPlayerView;
    readonly hand: PublicHandView;
    readonly recentEvents: readonly EngineDomainEvent[];
    readonly speed: AnimationSpeed;
    readonly epoch: number;
    readonly base: StepBase;
    readonly paresRound: boolean;
    readonly juegoRound: boolean;
  }
): boolean {
  const {
    playerView,
    hand,
    recentEvents,
    speed,
    epoch,
    base,
    paresRound,
    juegoRound,
  } = params;

  const quieroEv = recentEvents.find(
    (e): e is Extract<EngineDomainEvent, { readonly type: "BET_RESPONSE" }> =>
      e.type === "BET_RESPONSE" && e.response === "QUIERO"
  );
  const dejadaEv = recentEvents.find(
    (e): e is Extract<EngineDomainEvent, { readonly type: "DEJADA_AWARDED" }> =>
      e.type === "DEJADA_AWARDED"
  );

  if (quieroEv) {
    const quieroHoldMs = scaleCenterNoticeDurationMs(QUIERO_ACCEPTED_HOLD_MS, speed);
    if (quieroHoldMs > 0) {
      const isOrdago =
        playerView.phase === "ORDAGO_SHOWDOWN" ||
        hand.showdown?.kind === "ORDAGO_RESOLVED";
      const committed = hand.completedLances[quieroEv.lance]?.committedBet ?? 0;
      const lanceLabel = formatLanceName(quieroEv.lance);
      steps.push(
        makeStep(base, {
          durationMs: quieroHoldMs,
          centerNotice: isOrdago
            ? {
                key: `quiero-ordago-${epoch}-${quieroEv.lance}`,
                title: "¡Órdago aceptado!",
                subtitle: `A ${lanceLabel}, se descubren las cartas`,
                tone: "terracotta",
              }
            : {
                key: `quiero-${epoch}-${quieroEv.lance}`,
                title: "Envite visto",
                subtitle:
                  committed === 1
                    ? `A ${lanceLabel}, queda pendiente una piedra al recuento`
                    : committed >= 2
                      ? `A ${lanceLabel}, quedan pendientes ${committed} piedras al recuento`
                      : `A ${lanceLabel}, queda pendiente al recuento`,
                tone: "brass",
              },
          speechOverrides: {
            [quieroEv.seat]: {
              text: "Quiero",
              tone: "brass",
              key: `quiero-voice-${epoch}-${quieroEv.seat}`,
            },
          },
          suppressEventSpeech: true,
          presentedPhase: lanceIdToPhase(quieroEv.lance),
          presentedActiveSeat: quieroEv.seat,
          hideCurrentBetting: true,
          presentedParesDeclarations: paresRound
            ? HIDDEN_DECLARATIONS_MAP
            : (hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedJuegoDeclarations:
            paresRound || juegoRound
              ? HIDDEN_DECLARATIONS_MAP
              : (hand.juegoDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedCompletedLances: omitLances(
            hand.completedLances,
            lancesToHideDuringQuieroHold(quieroEv.lance, paresRound, juegoRound)
          ),
        })
      );
    }
    return true;
  }

  if (dejadaEv) {
    const noQuieroHoldMs = scaleCenterNoticeDurationMs(NO_QUIERO_HOLD_MS, speed);
    if (noQuieroHoldMs > 0) {
      const noQuieroEv = [...recentEvents]
        .reverse()
        .find(
          (e): e is Extract<EngineDomainEvent, { readonly type: "BET_RESPONSE" }> =>
            e.type === "BET_RESPONSE" && e.response === "NO_QUIERO"
        );
      const lanceLabel = formatLanceName(dejadaEv.lance);
      const isOrdago =
        dejadaEv.wasOrdago === true ||
        hand.completedLances[dejadaEv.lance]?.dejadaWasOrdago === true;
      const isReenvite = dejadaEv.points >= 2;
      steps.push(
        makeStep(base, {
          durationMs: noQuieroHoldMs,
          centerNotice: {
            key: `dejada-${epoch}-${dejadaEv.lance}`,
            title: isOrdago
              ? `Órdago a ${lanceLabel} no querido`
              : isReenvite
                ? `Reenvite a ${lanceLabel} no querido`
                : `Envite a ${lanceLabel} no querido`,
            subtitle: isReenvite
              ? `Cobran ${dejadaEv.points} piedras de la apuesta anterior`
              : "Cobran una piedra de dejada",
            tone: "terracotta",
          },
          speechOverrides: noQuieroEv
            ? {
                [noQuieroEv.seat]: {
                  text: "No quiero",
                  tone: "terracotta",
                  key: `noquiero-voice-${epoch}-${noQuieroEv.seat}`,
                },
              }
            : null,
          suppressEventSpeech: true,
          presentedPhase: lanceIdToPhase(dejadaEv.lance),
          presentedActiveSeat: noQuieroEv ? noQuieroEv.seat : null,
          hideCurrentBetting: true,
          presentedParesDeclarations: paresRound
            ? HIDDEN_DECLARATIONS_MAP
            : (hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedJuegoDeclarations:
            paresRound || juegoRound
              ? HIDDEN_DECLARATIONS_MAP
              : (hand.juegoDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedCompletedLances: omitLances(
            hand.completedLances,
            lancesToHideDuringQuieroHold(dejadaEv.lance, paresRound, juegoRound)
          ),
        })
      );
    }
    return true;
  }

  const lastPasoEv = [...recentEvents]
    .reverse()
    .find(
      (e): e is Extract<EngineDomainEvent, { readonly type: "LANCE_PASO_SPOKEN" }> =>
        e.type === "LANCE_PASO_SPOKEN"
    );
  const closedLanceInPass =
    lastPasoEv !== undefined &&
    hand.completedLances[lastPasoEv.lance]?.resolution === "PASS" &&
    recentEvents.some(
      (e) =>
        (e.type === "PHASE_CHANGED" &&
          e.from === lanceIdToPhase(lastPasoEv.lance)) ||
        e.type === "PARES_DECLARED" ||
        e.type === "JUEGO_DECLARED"
    );

  if (closedLanceInPass && lastPasoEv) {
    const pasoHoldMs = scaleCenterNoticeDurationMs(PASO_CLOSED_HOLD_MS, speed);
    if (pasoHoldMs > 0) {
      const lanceLabel = formatLanceName(lastPasoEv.lance);
      steps.push(
        makeStep(base, {
          durationMs: pasoHoldMs,
          centerNotice: {
            key: `paso-closed-${epoch}-${lastPasoEv.lance}`,
            title: `${lanceLabel} en paso`,
            subtitle: "Queda en paso para el recuento",
            tone: "ivory",
          },
          speechOverrides: {
            [lastPasoEv.seat]: {
              text: "Paso",
              tone: "ivory",
              key: `paso-voice-${epoch}-${lastPasoEv.seat}`,
            },
          },
          suppressEventSpeech: true,
          presentedPhase: lanceIdToPhase(lastPasoEv.lance),
          presentedActiveSeat: lastPasoEv.seat,
          hideCurrentBetting: true,
          presentedParesDeclarations: paresRound
            ? HIDDEN_DECLARATIONS_MAP
            : (hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedJuegoDeclarations:
            paresRound || juegoRound
              ? HIDDEN_DECLARATIONS_MAP
              : (hand.juegoDeclarations ?? HIDDEN_DECLARATIONS_MAP),
          presentedCompletedLances: omitLances(
            hand.completedLances,
            lancesToHideDuringQuieroHold(lastPasoEv.lance, paresRound, juegoRound)
          ),
        })
      );
    }
    return true;
  }

  if (hasFirstDefenderNoQuieroOnly(recentEvents)) {
    const firstBeatMs = scaleDurationMs(FIRST_NO_QUIERO_BEAT_MS, speed);
    if (firstBeatMs > 0) {
      steps.push(makeStep(base, { durationMs: firstBeatMs, suppressEventSpeech: false }));
    }
  }

  return false;
}
