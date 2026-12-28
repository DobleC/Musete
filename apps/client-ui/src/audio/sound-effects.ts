import type { EngineDomainEvent } from "@musete/mus-engine";
import { hasAnyContestedLanceEntry } from "../presentation/lance-herald-descriptors.js";
import { CUT_MS, DEAL_CARD_STAGGER_MS, REPLENISH_CARD_STAGGER_MS, SHUFFLE_MS, scaleDurationMs } from "../presentation/presentation-timing.js";
import { getAnimationSpeedMultiplier, useUiPreferencesStore, type AnimationSpeed } from "../store/use-ui-preferences-store.js";
import { synthesizeAcousticCue, type AcousticCue } from "./card-acoustics.js";

export type { AcousticCue };

export type SoundCue =
  | AcousticCue
  | "CARD_DEAL"
  | "MUS_SPEAK"
  | "MUS_CUT"
  | "BET_ENVIDO"
  | "BET_ORDAGO"
  | "BET_QUIERO"
  | "BET_NO_QUIERO";

const SOUND_MUTE_KEY = "musete.soundMuted";

function toAcousticCue(cue: SoundCue): AcousticCue {
  if (cue === "CARD_DEAL") return "CARD_DEAL_ONE";
  if (cue === "MUS_SPEAK") return "VOICE_PASO_MUS";
  if (cue === "MUS_CUT" || cue === "BET_ENVIDO" || cue === "BET_QUIERO") return "VOICE_BET_COINS";
  if (cue === "BET_NO_QUIERO") return "VOICE_NO_QUIERO";
  if (cue === "BET_ORDAGO") return "VOICE_ORDAGO";
  return cue;
}

class SoundEffectsController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted: boolean;

  public constructor() {
    this.muted = this.readInitialMuted();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && this.ctx?.state === "running") {
          void this.ctx.suspend().catch(() => {});
        } else if (document.visibilityState === "visible" && !this.muted && this.ctx?.state === "suspended") {
          void this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  private readInitialMuted(): boolean {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(SOUND_MUTE_KEY) === "1";
    } catch {
      return false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(nextMuted ? 0 : 1, this.ctx.currentTime);
    }
    if (nextMuted && this.ctx?.state === "running" && typeof this.ctx.suspend === "function") {
      void this.ctx.suspend().catch(() => {});
    } else if (!nextMuted && this.ctx?.state === "suspended" && typeof this.ctx.resume === "function") {
      void this.ctx.resume().catch(() => {});
    }
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(SOUND_MUTE_KEY, nextMuted ? "1" : "0");
    } catch {
      // Ignore storage failures in restricted webviews
    }
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private withReadyAudioBus(
    play: (bus: { readonly ctx: AudioContext; readonly out: AudioNode }) => void
  ): void {
    if (this.muted || typeof window === "undefined") return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;

    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        if (typeof this.ctx.createGain === "function") {
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        }
      } catch {
        return;
      }
    }

    const ctx = this.ctx;
    if (ctx.state === "closed") return;
    const out = this.masterGain ?? ctx.destination;
    if (ctx.state === "suspended") {
      if (typeof ctx.resume === "function") {
        const requestedAt = Date.now();
        void ctx.resume().then(() => {
          if (!this.muted && this.ctx === ctx && ctx.state === "running" && Date.now() - requestedAt < 400) {
            play({ ctx, out });
          }
        }).catch(() => {});
      }
      return;
    }
    play({ ctx, out });
  }

  public playCue(cue: SoundCue, delaySec = 0): void {
    this.withReadyAudioBus((bus) => {
      synthesizeAcousticCue(bus.ctx, toAcousticCue(cue), delaySec, 1, bus.out);
    });
  }

  public playShuffleAndCut(includeCut = true, speed: AnimationSpeed = useUiPreferencesStore.getState().animationSpeed): void {
    this.withReadyAudioBus((bus) => {
      if (speed === "OFF") {
        synthesizeAcousticCue(bus.ctx, includeCut ? "DECK_CUT" : "DECK_SHUFFLE", 0, 0.45, bus.out);
        return;
      }
      const timeScale = getAnimationSpeedMultiplier(speed);
      synthesizeAcousticCue(bus.ctx, "DECK_SHUFFLE", 0, timeScale, bus.out);
      if (includeCut) synthesizeAcousticCue(bus.ctx, "DECK_CUT", scaleDurationMs(SHUFFLE_MS, speed) / 1000, timeScale, bus.out);
    });
  }

  public playDealSequence(
    cardCount: number,
    staggerMs?: number,
    initialDelayMs = 0,
    speed: AnimationSpeed = useUiPreferencesStore.getState().animationSpeed
  ): void {
    if (cardCount <= 0) return;
    this.withReadyAudioBus((bus) => {
      if (speed === "OFF") {
        synthesizeAcousticCue(bus.ctx, "CARD_DEAL_ONE", initialDelayMs / 1000, 1, bus.out);
        return;
      }
      const stepMs = staggerMs ?? scaleDurationMs(DEAL_CARD_STAGGER_MS, speed);
      for (let i = 0; i < Math.min(16, cardCount); i += 1) {
        synthesizeAcousticCue(bus.ctx, "CARD_DEAL_ONE", (initialDelayMs + i * stepMs) / 1000, 1, bus.out);
      }
    });
  }

  public playForDomainEvents(events: readonly EngineDomainEvent[]): void {
    if (this.muted || events.length === 0) return;
    const speed = useUiPreferencesStore.getState().animationSpeed;

    if (events.some((ev) => ev.type === "MATCH_WON" || ev.type === "GAME_WON")) return this.playCue("VICTORY_FANFARE");

    const hasPerete = events.some((ev) => ev.type === "PERETE_FORCED_MUS");
    if (events.some((ev) => ev.type === "HAND_DEALT")) {
      this.playShuffleAndCut(true, speed);
      const dealStartMs = scaleDurationMs(SHUFFLE_MS + CUT_MS, speed);
      const stagger = scaleDurationMs(DEAL_CARD_STAGGER_MS, speed);
      this.playDealSequence(16, stagger, dealStartMs, speed);
      if (hasPerete) this.playCue("VOICE_ORDAGO", speed === "OFF" ? 0.08 : (dealStartMs + 16 * stagger) / 1000);
      return;
    }

    const discardDone = events.find((ev) => ev.type === "DISCARD_COMPLETED");
    if (discardDone) {
      this.playCue("CARD_DISCARD", 0);
      const total = discardDone.counts[0] + discardDone.counts[1] + discardDone.counts[2] + discardDone.counts[3];
      const recycleMs = discardDone.recycledDeck ? scaleDurationMs(Math.round(SHUFFLE_MS * 0.75), speed) : 0;
      if (discardDone.recycledDeck && speed !== "OFF") this.playCue("DECK_SHUFFLE", 0.07);
      const stagger = scaleDurationMs(REPLENISH_CARD_STAGGER_MS, speed);
      this.playDealSequence(total, stagger, 90 + recycleMs, speed);
      if (hasPerete) this.playCue("VOICE_ORDAGO", speed === "OFF" ? 0.1 : (90 + recycleMs + total * stagger) / 1000);
      return;
    }

    if (hasPerete) return this.playCue("VOICE_ORDAGO");
    if (events.some((ev) => ev.type === "DISCARD_SUBMITTED")) return this.playCue("CARD_DISCARD");

    const enteredLance = hasAnyContestedLanceEntry(events);
    let playedVoice = false;

    for (const ev of events) {
      if (ev.type === "MUS_SPOKEN") {
        this.playCue(ev.decision === "CORTAR_MUS" ? "VOICE_BET_COINS" : "VOICE_PASO_MUS");
        playedVoice = true;
        break;
      }
      if (ev.type === "LANCE_PASO_SPOKEN") {
        this.playCue("VOICE_PASO_MUS");
        playedVoice = true;
        break;
      }
      if (ev.type === "BET_PLACED") {
        this.playCue(ev.offer === "ORDAGO" ? "VOICE_ORDAGO" : "VOICE_BET_COINS");
        playedVoice = true;
        break;
      }
      if (ev.type === "BET_RESPONSE") {
        this.playCue(ev.response === "QUIERO" ? "VOICE_BET_COINS" : "VOICE_NO_QUIERO");
        if (ev.response === "NO_QUIERO" && events.some((e) => e.type === "DEJADA_AWARDED")) {
          this.playCue("VOICE_BET_COINS", speed === "FAST" ? 0.14 : 0.24);
        }
        playedVoice = true;
        break;
      }
      if (ev.type === "SIGNAL_EMITTED" || ev.type === "SIGNAL_INTERCEPTED") {
        this.playCue("SIGNAL_PING");
        return;
      }
    }

    if (enteredLance) {
      this.playCue("LANCE_HERALD", !playedVoice ? 0 : speed === "OFF" ? 0.04 : 0.14);
    }
  }
}

export const soundEffects = new SoundEffectsController();
