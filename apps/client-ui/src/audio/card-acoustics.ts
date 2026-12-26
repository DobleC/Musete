export type AcousticCue =
  | "DECK_SHUFFLE"
  | "DECK_CUT"
  | "CARD_DEAL_ONE"
  | "DECK_SLIDE"
  | "CARD_DISCARD"
  | "LANCE_HERALD"
  | "VOICE_PASO_MUS"
  | "VOICE_BET_COINS"
  | "VOICE_NO_QUIERO"
  | "VOICE_ORDAGO"
  | "SIGNAL_PING"
  | "VICTORY_FANFARE";

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  const cached = noiseBufferCache.get(ctx);
  if (cached) return cached;
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const frameCount = Math.max(1024, Math.floor(sampleRate * 0.35));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const channel = buffer.getChannelData(0);
    let state = 0x6d2b79f5;
    for (let i = 0; i < frameCount; i += 1) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      channel[i] = ((state >>> 0) / 0xffffffff) * 2 - 1;
    }
    noiseBufferCache.set(ctx, buffer);
    return buffer;
  } catch {
    return null;
  }
}

interface FilteredNoiseBurst {
  readonly delaySec: number;
  readonly durationSec: number;
  readonly filterType: BiquadFilterType;
  readonly startFreqHz: number;
  readonly endFreqHz?: number;
  readonly q?: number;
  readonly gainPeak: number;
}

function playFilteredNoise(
  ctx: AudioContext,
  opts: FilteredNoiseBurst,
  destination: AudioNode = ctx.destination
): void {
  const buffer = getNoiseBuffer(ctx);
  if (!buffer) return;
  try {
    const t0 = ctx.currentTime + Math.max(0, opts.delaySec);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(opts.startFreqHz, t0);
    if (opts.endFreqHz !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreqHz), t0 + opts.durationSec);
    }
    filter.Q.setValueAtTime(opts.q ?? 1.4, t0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.linearRampToValueAtTime(opts.gainPeak, t0 + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + opts.durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(t0);
    src.stop(t0 + opts.durationSec + 0.015);
  } catch {
    // Ignore partial Web Audio mocks
  }
}

interface DampedTransient {
  readonly delaySec: number;
  readonly durationSec: number;
  readonly startHz: number;
  readonly endHz: number;
  readonly oscType?: OscillatorType;
  readonly lowpassHz?: number;
  readonly gainPeak: number;
}

function playDampedTransient(
  ctx: AudioContext,
  opts: DampedTransient,
  destination: AudioNode = ctx.destination
): void {
  try {
    const t0 = ctx.currentTime + Math.max(0, opts.delaySec);
    const osc = ctx.createOscillator();
    osc.type = opts.oscType ?? "sine";
    osc.frequency.setValueAtTime(opts.startHz, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, opts.endHz), t0 + opts.durationSec);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.linearRampToValueAtTime(opts.gainPeak, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + opts.durationSec);
    let filter: BiquadFilterNode | null = null;
    if (typeof ctx.createBiquadFilter === "function" && opts.lowpassHz !== undefined) {
      filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(opts.lowpassHz, t0);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(destination);
    osc.onended = () => {
      osc.disconnect();
      filter?.disconnect();
      gain.disconnect();
    };
    osc.start(t0);
    osc.stop(t0 + opts.durationSec + 0.015);
  } catch {
    // Ignore partial Web Audio mocks
  }
}

const SHUFFLE_RIFFLE_OFFSETS = [0, 0.08, 0.16, 0.25, 0.43, 0.51, 0.6, 0.69, 0.79] as const;

export function synthesizeAcousticCue(
  ctx: AudioContext,
  cue: AcousticCue,
  offsetSec = 0,
  timeScale = 1,
  destination: AudioNode = ctx.destination
): void {
  const scale = Math.max(0.35, timeScale);
  const noise = (opts: FilteredNoiseBurst): void => playFilteredNoise(ctx, opts, destination);
  const tone = (opts: DampedTransient): void => playDampedTransient(ctx, opts, destination);
  switch (cue) {
    case "DECK_SHUFFLE":
      SHUFFLE_RIFFLE_OFFSETS.forEach((stepSec, i) => {
        noise({
          delaySec: offsetSec + stepSec * scale,
          durationSec: 0.044,
          filterType: "bandpass",
          startFreqHz: 1420 + (i % 4) * 190,
          endFreqHz: 2480,
          q: 1.85,
          gainPeak: 0.042,
        });
      });
      tone({
        delaySec: offsetSec + 0.87 * scale,
        durationSec: 0.065,
        startHz: 148,
        endHz: 84,
        oscType: "triangle",
        lowpassHz: 310,
        gainPeak: 0.052,
      });
      return;
    case "DECK_CUT":
      noise({ delaySec: offsetSec + 0.02 * scale, durationSec: 0.14 * scale, filterType: "bandpass", startFreqHz: 860, endFreqHz: 540, q: 1.15, gainPeak: 0.028 });
      tone({ delaySec: offsetSec + 0.38 * scale, durationSec: 0.085, startHz: 126, endHz: 66, oscType: "triangle", lowpassHz: 265, gainPeak: 0.088 });
      noise({ delaySec: offsetSec + 0.39 * scale, durationSec: 0.048, filterType: "bandpass", startFreqHz: 1120, endFreqHz: 680, q: 1.25, gainPeak: 0.028 });
      noise({ delaySec: offsetSec + 0.72 * scale, durationSec: 0.14 * scale, filterType: "bandpass", startFreqHz: 790, endFreqHz: 510, q: 1.1, gainPeak: 0.025 });
      return;
    case "CARD_DEAL_ONE":
      noise({ delaySec: offsetSec, durationSec: 0.062, filterType: "bandpass", startFreqHz: 2150, endFreqHz: 1220, q: 1.55, gainPeak: 0.038 });
      tone({ delaySec: offsetSec + 0.046, durationSec: 0.038, startHz: 162, endHz: 102, lowpassHz: 320, gainPeak: 0.024 });
      return;
    case "DECK_SLIDE":
      noise({ delaySec: offsetSec, durationSec: 0.16, filterType: "bandpass", startFreqHz: 820, endFreqHz: 510, q: 1.1, gainPeak: 0.034 });
      return;
    case "CARD_DISCARD":
      noise({ delaySec: offsetSec, durationSec: 0.09, filterType: "lowpass", startFreqHz: 1180, endFreqHz: 560, q: 0.9, gainPeak: 0.038 });
      tone({ delaySec: offsetSec + 0.015, durationSec: 0.06, startHz: 142, endHz: 88, lowpassHz: 280, gainPeak: 0.042 });
      return;
    case "LANCE_HERALD":
      tone({ delaySec: offsetSec, durationSec: 0.095, startHz: 172, endHz: 98, oscType: "triangle", lowpassHz: 380, gainPeak: 0.06 });
      tone({ delaySec: offsetSec + 0.016, durationSec: 0.14, startHz: 349.23, endHz: 344, oscType: "triangle", lowpassHz: 980, gainPeak: 0.028 });
      noise({ delaySec: offsetSec + 0.004, durationSec: 0.04, filterType: "bandpass", startFreqHz: 920, endFreqHz: 620, q: 1.2, gainPeak: 0.02 });
      return;
    case "VOICE_PASO_MUS":
      tone({ delaySec: offsetSec, durationSec: 0.062, startHz: 235, endHz: 132, oscType: "triangle", lowpassHz: 460, gainPeak: 0.058 });
      return;
    case "VOICE_BET_COINS":
      tone({ delaySec: offsetSec, durationSec: 0.055, startHz: 175, endHz: 112, lowpassHz: 340, gainPeak: 0.045 });
      tone({ delaySec: offsetSec + 0.008, durationSec: 0.11, startHz: 1680, endHz: 1640, lowpassHz: 3100, gainPeak: 0.03 });
      tone({ delaySec: offsetSec + 0.024, durationSec: 0.095, startHz: 2480, endHz: 2420, lowpassHz: 3400, gainPeak: 0.022 });
      return;
    case "VOICE_NO_QUIERO":
      tone({ delaySec: offsetSec, durationSec: 0.068, startHz: 218, endHz: 138, oscType: "triangle", lowpassHz: 390, gainPeak: 0.052 });
      tone({ delaySec: offsetSec + 0.072, durationSec: 0.085, startHz: 164, endHz: 98, oscType: "triangle", lowpassHz: 320, gainPeak: 0.052 });
      return;
    case "VOICE_ORDAGO":
      tone({ delaySec: offsetSec, durationSec: 0.22, startHz: 138, endHz: 54, oscType: "triangle", lowpassHz: 310, gainPeak: 0.115 });
      tone({ delaySec: offsetSec + 0.012, durationSec: 0.25, startHz: 196, endHz: 146, lowpassHz: 420, gainPeak: 0.058 });
      noise({ delaySec: offsetSec, durationSec: 0.028, filterType: "bandpass", startFreqHz: 1080, endFreqHz: 680, q: 1.3, gainPeak: 0.036 });
      return;
    case "SIGNAL_PING":
      tone({ delaySec: offsetSec, durationSec: 0.085, startHz: 587.33, endHz: 584, lowpassHz: 1500, gainPeak: 0.034 });
      tone({ delaySec: offsetSec + 0.055, durationSec: 0.095, startHz: 880, endHz: 876, lowpassHz: 1700, gainPeak: 0.028 });
      return;
    case "VICTORY_FANFARE":
      for (const [idx, hz] of [392, 493.88, 587.33, 783.99].entries()) {
        tone({ delaySec: offsetSec + idx * 0.09, durationSec: idx === 3 ? 0.28 : 0.14, startHz: hz, endHz: hz * 0.995, oscType: "triangle", lowpassHz: 1450, gainPeak: 0.062 });
      }
      return;
  }
}
