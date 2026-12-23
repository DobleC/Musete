import { useEffect, useRef, useState } from "react";
import type { EngineDomainEvent, SeatIndex } from "@musete/mus-engine";
import type { PublicPlayerView } from "@musete/shared-protocol";
import { soundEffects } from "../audio/sound-effects.js";
import type { SpeechDescriptor } from "../components/table/table-helpers.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import {
  DISCARD_FLIGHT_MS,
  DISCARD_SPEECH_HOLD_MS,
  scaleDurationMs,
} from "./presentation-timing.js";
import type { FlyingDiscardBatch } from "./table-presentation-types.js";

interface DiscardSpeechCursor {
  readonly eventsRef: readonly EngineDomainEvent[];
  readonly handId: string;
  readonly speed: AnimationSpeed;
  readonly speeches: Partial<Record<SeatIndex, SpeechDescriptor>>;
  readonly pendingTimerBatch: ReadonlyArray<{
    readonly seat: SeatIndex;
    readonly key: string;
  }>;
}

export interface DiscardAnimationsState {
  readonly flyingDiscards: readonly FlyingDiscardBatch[];
  readonly discardSpeeches: Partial<Readonly<Record<SeatIndex, SpeechDescriptor>>>;
}

function buildHandIdentifier(playerView: PublicPlayerView | null): string {
  if (!playerView?.hand) return "none";
  return `${playerView.gameNumber}-${playerView.hand.handNumber}`;
}

/**
 * Manages independent per-seat discard card flights and auto-expiring
 * "Descarto X" voice bubbles so multiple simultaneous discards stay visible
 * for `DISCARD_SPEECH_HOLD_MS` and then disappear cleanly without sticking.
 */
export function useDiscardAnimations(
  playerView: PublicPlayerView | null,
  recentEvents: readonly EngineDomainEvent[],
  animationSpeed: AnimationSpeed,
  epoch: number
): DiscardAnimationsState {
  const handId = buildHandIdentifier(playerView);
  const [flyingDiscards, setFlyingDiscards] = useState<readonly FlyingDiscardBatch[]>([]);
  const [speechCursor, setSpeechCursor] = useState<DiscardSpeechCursor>(() => ({
    eventsRef: recentEvents,
    handId,
    speed: animationSpeed,
    speeches: {},
    pendingTimerBatch: [],
  }));

  const flightTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const speechTimersRef = useRef<Map<SeatIndex, ReturnType<typeof setTimeout>>>(new Map());
  const processedEpochRef = useRef<number>(
    recentEvents.some((e) => e.type === "HAND_DEALT") ? 0 : 1
  );

  let activeSpeechCursor = speechCursor;
  if (
    speechCursor.eventsRef !== recentEvents ||
    speechCursor.handId !== handId ||
    speechCursor.speed !== animationSpeed
  ) {
    if (animationSpeed === "OFF") {
      activeSpeechCursor = {
        eventsRef: recentEvents,
        handId,
        speed: animationSpeed,
        speeches: {},
        pendingTimerBatch: [],
      };
    } else {
      const baseSpeeches: Partial<Record<SeatIndex, SpeechDescriptor>> =
        speechCursor.handId === handId ? { ...speechCursor.speeches } : {};
      const batch: Array<{ readonly seat: SeatIndex; readonly key: string }> = [];

      if (speechCursor.eventsRef !== recentEvents) {
        for (const ev of recentEvents) {
          if (ev.type === "DISCARD_SUBMITTED") {
            const key = `disc-speech-${epoch}-${ev.seat}`;
            baseSpeeches[ev.seat] = {
              text: `Descarto ${ev.count}`,
              tone: "brass",
              key,
            };
            batch.push({ seat: ev.seat, key });
          }
        }
      }

      activeSpeechCursor = {
        eventsRef: recentEvents,
        handId,
        speed: animationSpeed,
        speeches: baseSpeeches,
        pendingTimerBatch: batch,
      };
    }
    setSpeechCursor(activeSpeechCursor);
  }

  useEffect(() => {
    const flightTimers = flightTimersRef.current;
    const speechTimers = speechTimersRef.current;
    return () => {
      for (const t of flightTimers) clearTimeout(t);
      flightTimers.clear();
      for (const t of speechTimers.values()) clearTimeout(t);
      speechTimers.clear();
    };
  }, []);

  useEffect(() => {
    if (animationSpeed === "OFF") {
      for (const t of speechTimersRef.current.values()) clearTimeout(t);
      speechTimersRef.current.clear();
      return;
    }

    if (activeSpeechCursor.pendingTimerBatch.length === 0) return;
    const holdMs = scaleDurationMs(DISCARD_SPEECH_HOLD_MS, animationSpeed);

    for (const item of activeSpeechCursor.pendingTimerBatch) {
      const prevTimer = speechTimersRef.current.get(item.seat);
      if (prevTimer !== undefined) clearTimeout(prevTimer);

      const timer = setTimeout(() => {
        speechTimersRef.current.delete(item.seat);
        setSpeechCursor((prev) => {
          if (prev.speeches[item.seat]?.key !== item.key) return prev;
          const nextSpeeches = { ...prev.speeches };
          delete nextSpeeches[item.seat];
          return { ...prev, speeches: nextSpeeches };
        });
      }, holdMs);
      speechTimersRef.current.set(item.seat, timer);
    }
  }, [activeSpeechCursor.pendingTimerBatch, animationSpeed]);

  useEffect(() => {
    if (animationSpeed === "OFF") {
      for (const timer of flightTimersRef.current) clearTimeout(timer);
      flightTimersRef.current.clear();
      setFlyingDiscards([]);
      processedEpochRef.current = epoch;
      return;
    }

    if (processedEpochRef.current === epoch) return;
    processedEpochRef.current = epoch;

    if (
      playerView?.hand?.musCorridoActive &&
      playerView.phase === "SPEAK_MUS" &&
      recentEvents.some((e) => e.type === "MUS_SPOKEN" && e.decision === "MUS")
    ) {
      soundEffects.playCue("DECK_SLIDE", 0.07);
    }

    const submitted = recentEvents.filter(
      (e): e is Extract<EngineDomainEvent, { readonly type: "DISCARD_SUBMITTED" }> =>
        e.type === "DISCARD_SUBMITTED" && e.count > 0
    );
    if (submitted.length === 0) return;

    const durationMs = scaleDurationMs(DISCARD_FLIGHT_MS, animationSpeed);
    const created: FlyingDiscardBatch[] = submitted.map((ev, idx) => ({
      id: `disc-fly-${epoch}-${ev.seat}-${idx}`,
      fromSeat: ev.seat,
      count: ev.count,
      durationMs,
    }));

    setFlyingDiscards((prev) => [...prev, ...created]);
    const createdIds = new Set(created.map((item) => item.id));
    const timer = setTimeout(() => {
      flightTimersRef.current.delete(timer);
      setFlyingDiscards((prev) => prev.filter((item) => !createdIds.has(item.id)));
    }, durationMs);
    flightTimersRef.current.add(timer);
  }, [
    epoch,
    animationSpeed,
    playerView?.hand?.musCorridoActive,
    playerView?.phase,
    recentEvents,
  ]);

  return {
    flyingDiscards,
    discardSpeeches: activeSpeechCursor.speeches,
  };
}
