// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LobbyState } from "@musete/shared-protocol";
import { ServerMessageSchema } from "@musete/shared-protocol";
import type { DiscoveredLanRoom, HostInboundEvent, HostServerInfo, LanInterfaceCandidate, PlatformAdapter, ReleaseWakeLockFn, StartLanHostConfig, StopScanFn } from "../src/adapters/index.js";
import { soundEffects } from "../src/audio/sound-effects.js";
import { HostMatchController, computeParallelDiscardDelayMs } from "../src/host/index.js";
import { REGLEMENTARY_CARD_ASSET_PATHS, getRetainedCardAssetCount, isCardAssetDecoded, preloadAllCardAssets } from "../src/presentation/card-asset-preloader.js";
import {
  CUT_MS, DEAL_CARD_FLIGHT_MS, DEAL_CARD_STAGGER_MS, DEAL_REVEAL_FLIP_MS,
  LANCE_TRANSITION_PAUSE_MS, PASO_CLOSED_HOLD_MS, PERETE_BANNER_MS, SHUFFLE_MS,
  computeCpuChoreographyHoldMs, computeDealRitualDurationMs,
  computeSingleDeclarationRoundMs, scaleDurationMs,
} from "../src/presentation/presentation-timing.js";
import { ANIMATION_SPEED_STORAGE_KEY, formatAnimationSpeedLabel, formatAnimationSpeedShort, getAnimationSpeedMultiplier, useUiPreferencesStore } from "../src/store/index.js";
import type { MatchState } from "@musete/mus-engine";

class MockHostAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;
  public canHostLanServer(): boolean { return true; }
  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> { return []; }
  public async startLanHost(cfg: StartLanHostConfig, _cb: (ev: HostInboundEvent) => void): Promise<HostServerInfo> {
    return { port: 4173, pin: cfg.pin, roomName: cfg.roomName, interfaces: [], primaryUrl: "http://127.0.0.1:4173", allUrls: [] };
  }
  public async stopLanHost(): Promise<void> {}
  public async sendToPeer(_peerId: string, jsonPayload: string): Promise<void> { ServerMessageSchema.parse(JSON.parse(jsonPayload)); }
  public async broadcastToPeers(): Promise<number> { return 0; }
  public async scanLanRooms(_cb: (room: DiscoveredLanRoom) => void): Promise<StopScanFn> { return async () => {}; }
  public async requestWakeLock(): Promise<ReleaseWakeLockFn> { return async () => {}; }
}

const card = (suit: "oros" | "copas" | "espadas" | "bastos", faceValue: 1 | 4 | 6 | 7) => ({ id: `${suit}_${faceValue}` as const, suit, faceValue });

function createRestoredHost(lobby: LobbyState, matchState: MatchState, seq = 4): HostMatchController {
  const ctrl = new HostMatchController({
    adapter: new MockHostAdapter(), roomName: "Mesa Restaurada", pin: lobby.pin, hostDisplayName: "Humano", animationSpeed: "NORMAL",
    restoreSnapshot: { version: 1, savedAt: Date.now(), seq, lobby, matchState, seatTokens: { 0: "musete-s0-0123456789abcdef", 1: "musete-s1-0123456789abcdef", 2: "musete-s2-0123456789abcdef", 3: "musete-s3-0123456789abcdef" }, lastProcessedSeqBySeat: { 0: seq, 1: 0, 2: 0, 3: 0 } },
  });
  ctrl.connectLocalHostSession();
  return ctrl;
}

describe("Human x1/x2 Cadence, Preloader, Acoustics & CPU Sync (T-GP-8.1 & T-GP-12.1)", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    useUiPreferencesStore.getState().setAnimationSpeed("NORMAL");
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, "matchMedia", { writable: true, configurable: true, value: originalMatchMedia });
    localStorage.clear();
    useUiPreferencesStore.getState().setAnimationSpeed("NORMAL");
  });

  it("cycles animationSpeed (NORMAL=1x -> FAST=0.47x -> SLOW=2x) and persists to localStorage", () => {
    expect(useUiPreferencesStore.getState().animationSpeed).toBe("NORMAL");
    expect([getAnimationSpeedMultiplier("SLOW"), getAnimationSpeedMultiplier("NORMAL"), getAnimationSpeedMultiplier("FAST"), getAnimationSpeedMultiplier("OFF")]).toEqual([2, 1, 0.47, 0]);
    expect([formatAnimationSpeedLabel("SLOW"), formatAnimationSpeedLabel("NORMAL"), formatAnimationSpeedLabel("FAST"), formatAnimationSpeedLabel("OFF")]).toEqual(["Lento", "Normal", "Rápido", "Apagadas"]);
    expect([formatAnimationSpeedShort("SLOW"), formatAnimationSpeedShort("NORMAL"), formatAnimationSpeedShort("FAST"), formatAnimationSpeedShort("OFF")]).toEqual(["Lento", "Normal", "Rápido", "Off"]);

    expect(useUiPreferencesStore.getState().cycleAnimationSpeed()).toBe("FAST");
    expect(localStorage.getItem(ANIMATION_SPEED_STORAGE_KEY)).toBe("FAST");
    expect(useUiPreferencesStore.getState().cycleAnimationSpeed()).toBe("SLOW");
    expect(localStorage.getItem(ANIMATION_SPEED_STORAGE_KEY)).toBe("SLOW");
    expect(useUiPreferencesStore.getState().cycleAnimationSpeed()).toBe("NORMAL");
    expect(localStorage.getItem(ANIMATION_SPEED_STORAGE_KEY)).toBe("NORMAL");

    localStorage.setItem(ANIMATION_SPEED_STORAGE_KEY, "OFF");
    expect(useUiPreferencesStore.getState().syncFromEnvironment()).toBe("NORMAL");
    localStorage.setItem(ANIMATION_SPEED_STORAGE_KEY, "SLOW");
    expect(useUiPreferencesStore.getState().syncFromEnvironment()).toBe("SLOW");
    localStorage.setItem(ANIMATION_SPEED_STORAGE_KEY, "FAST");
    expect(useUiPreferencesStore.getState().syncFromEnvironment()).toBe("FAST");
  });

  it("preloads and retains all 41 reglementary SVG card assets cleanly in jsdom", async () => {
    expect(REGLEMENTARY_CARD_ASSET_PATHS).toHaveLength(41);
    expect(REGLEMENTARY_CARD_ASSET_PATHS[0]).toBe("/cards/reverso.svg");
    expect(REGLEMENTARY_CARD_ASSET_PATHS.some((p) => p.includes("_8.svg") || p.includes("_9.svg"))).toBe(false);

    await preloadAllCardAssets();
    expect(getRetainedCardAssetCount()).toBe(41);
    expect(isCardAssetDecoded("reverso")).toBe(true);
    expect(isCardAssetDecoded("oros_1")).toBe(true);
    expect(isCardAssetDecoded("/cards/bastos_12.svg")).toBe(true);
  });

  it("calibrates realistic human x1 deal (~4.14s cards + ~1.94s shuffle/cut) and syncs lance holds without double-pausing Punto", () => {
    expect([SHUFFLE_MS, CUT_MS, DEAL_CARD_STAGGER_MS, DEAL_CARD_FLIGHT_MS, LANCE_TRANSITION_PAUSE_MS]).toEqual([1000, 940, 235, 380, 3350]);
    const dealOnlyMs = 16 * DEAL_CARD_STAGGER_MS + DEAL_CARD_FLIGHT_MS;
    expect(dealOnlyMs).toBe(4140);

    const dealExpected = SHUFFLE_MS + CUT_MS + dealOnlyMs + DEAL_REVEAL_FLIP_MS;
    expect(computeDealRitualDurationMs(16, true, "NORMAL")).toBe(dealExpected);
    expect(computeDealRitualDurationMs(16, true, "FAST")).toBe(Math.round(dealExpected * 0.47));
    expect(computeDealRitualDurationMs(16, true, "OFF")).toBe(0);

    const dealtAndPerete = [
      { type: "HAND_DEALT", handNumber: 1, manoSeat: 0, dealerSeat: 3, cutterSeat: 2, isMusCorrido: true },
      { type: "PERETE_FORCED_MUS", seats: [2] },
    ] as const;
    expect(computeCpuChoreographyHoldMs(dealtAndPerete, "NORMAL")).toBe(dealExpected + PERETE_BANNER_MS);
    expect(computeCpuChoreographyHoldMs(dealtAndPerete, "FAST")).toBe(
      scaleDurationMs(dealExpected, "FAST") + Math.round(PERETE_BANNER_MS / 2)
    );
    expect(computeCpuChoreographyHoldMs(dealtAndPerete, "OFF")).toBe(0);

    const enterGrande = [
      { type: "MUS_SPOKEN", seat: 0, decision: "CORTAR_MUS" },
      { type: "PHASE_CHANGED", from: "SPEAK_MUS", to: "LANCE_GRANDE" },
    ] as const;
    expect(computeCpuChoreographyHoldMs(enterGrande, "NORMAL", false)).toBe(LANCE_TRANSITION_PAUSE_MS);
    expect(computeCpuChoreographyHoldMs(enterGrande, "FAST", false)).toBe(Math.round(LANCE_TRANSITION_PAUSE_MS / 2));

    const doubleOmittedToPunto = [
      { type: "LANCE_OMITTED", lance: "PARES", reason: "NONE_ELIGIBLE", eligibleTeam: null, nextTarget: "JUEGO" },
      { type: "LANCE_OMITTED", lance: "JUEGO", reason: "NONE_ELIGIBLE", eligibleTeam: null, nextTarget: "PUNTO" },
      { type: "PHASE_CHANGED", from: "LANCE_CHICA", to: "LANCE_PUNTO" },
    ] as const;
    expect(computeCpuChoreographyHoldMs(doubleOmittedToPunto, "NORMAL", false)).toBe(
      2 * computeSingleDeclarationRoundMs(true, "NORMAL")
    );
    expect(computeCpuChoreographyHoldMs(doubleOmittedToPunto, "FAST", false)).toBe(
      2 * computeSingleDeclarationRoundMs(true, "FAST")
    );

    const omittedParesThenContestedJuego = [
      { type: "LANCE_OMITTED", lance: "PARES", reason: "NONE_ELIGIBLE", eligibleTeam: null, nextTarget: "JUEGO" },
      { type: "PHASE_CHANGED", from: "LANCE_CHICA", to: "LANCE_JUEGO" },
    ] as const;
    expect(computeCpuChoreographyHoldMs(omittedParesThenContestedJuego, "NORMAL", false)).toBe(
      computeSingleDeclarationRoundMs(true, "NORMAL") + computeSingleDeclarationRoundMs(false, "NORMAL")
    );
  });

  it("schedules 3 CPUs in parallel during DISCARD and waits for card replenishment before speaking Mus", async () => {
    for (const u of [0, 0.5, 0.999999]) {
      expect(computeParallelDiscardDelayMs(u, "NORMAL")).toBeGreaterThanOrEqual(500);
      expect(computeParallelDiscardDelayMs(u, "NORMAL")).toBeLessThanOrEqual(1200);
      expect(computeParallelDiscardDelayMs(u, "FAST")).toBeGreaterThanOrEqual(235);
      expect(computeParallelDiscardDelayMs(u, "FAST")).toBeLessThanOrEqual(600);
      expect(computeParallelDiscardDelayMs(u, "OFF")).toBe(60);
    }

    vi.useFakeTimers();
    const seedCtrl = new HostMatchController({ adapter: new MockHostAdapter(), roomName: "Seed", pin: "8181", hostDisplayName: "Humano", fillWithBots: true, rngSeed: 7, botThinkDelayMs: 0 });
    seedCtrl.connectLocalHostSession();
    await seedCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    const baseState = seedCtrl.getAuthoritativeMatchState();

    const preDiscardState: MatchState = {
      ...baseState,
      phase: "SPEAK_MUS",
      hand: { ...baseState.hand!, manoSeat: 1, musCorridoActive: false, musResponses: { 0: null, 1: "MUS", 2: "MUS", 3: "MUS" }, activeSeat: 0 },
    };

    const liveCtrl = createRestoredHost(seedCtrl.getLobbyState(), preDiscardState, 4);
    await liveCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 5, action: { type: "SPEAK_MUS", seat: 0, decision: "MUS" } });
    expect(liveCtrl.getAuthoritativeMatchState().phase).toBe("DISCARD");

    vi.advanceTimersByTime(250);
    expect(liveCtrl.getAuthoritativeMatchState().hand?.pendingDiscards).toEqual({ 0: null, 1: null, 2: null, 3: null });

    const myCard = liveCtrl.getAuthoritativeMatchState().hand!.hands[0][0]!.id;
    await liveCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 6, action: { type: "SUBMIT_DISCARD", seat: 0, cardIds: [myCard] } });
    expect(liveCtrl.getAuthoritativeMatchState().phase).toBe("DISCARD");

    vi.advanceTimersByTime(960);
    expect(liveCtrl.getAuthoritativeMatchState().phase).toBe("SPEAK_MUS");
    expect(liveCtrl.getAuthoritativeMatchState().hand?.discardRoundCount).toBe(1);

    expect(liveCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    vi.advanceTimersByTime(1200);
    expect(liveCtrl.getAuthoritativeMatchState().hand?.musResponses[1]).toBeNull();
    vi.advanceTimersByTime(4200);
    expect(liveCtrl.getAuthoritativeMatchState().hand?.musResponses[1]).not.toBeNull();

    seedCtrl.dispose();
    liveCtrl.dispose();
  });

  it("holds CPU turn during HAND_DEALT (~6.08s), LANCE_GRANDE herald (950ms), and LANCE_OMITTED -> PUNTO (2100ms)", async () => {
    vi.useFakeTimers();
    const seedCtrl = new HostMatchController({
      adapter: new MockHostAdapter(),
      roomName: "Seed",
      pin: "8383",
      hostDisplayName: "Humano",
      initialRules: { enableMusCorridoFirstHand: false },
      fillWithBots: true,
      rngSeed: 7,
      botThinkDelayMs: 0,
    });
    seedCtrl.connectLocalHostSession();
    const lobby = seedCtrl.getLobbyState();
    const lobbyMatch: MatchState = { ...seedCtrl.getAuthoritativeMatchState(), nextInitialManoSeat: 1 };

    const dealCtrl = createRestoredHost(lobby, lobbyMatch, 0);
    await dealCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    expect(dealCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    vi.advanceTimersByTime(6300);
    expect(dealCtrl.getAuthoritativeMatchState().lastSignal).toBeNull();
    expect(dealCtrl.getAuthoritativeMatchState().hand?.musResponses[1]).toBeNull();
    vi.advanceTimersByTime(1400);
    const afterFirstPostDealBeat = dealCtrl.getAuthoritativeMatchState();
    expect(
      afterFirstPostDealBeat.lastSignal !== null ||
        afterFirstPostDealBeat.hand?.musResponses[1] !== null
    ).toBe(true);
    vi.advanceTimersByTime(2300);
    expect(dealCtrl.getAuthoritativeMatchState().hand?.musResponses[1]).not.toBeNull();

    await seedCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    const started = seedCtrl.getAuthoritativeMatchState();
    const preCutState: MatchState = {
      ...started,
      phase: "SPEAK_MUS",
      hand: { ...started.hand!, manoSeat: 1, musCorridoActive: false, musResponses: { 0: null, 1: "MUS", 2: "MUS", 3: "MUS" }, activeSeat: 0 },
    };
    const cutCtrl = createRestoredHost(lobby, preCutState, 4);
    await cutCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 5, action: { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" } });
    expect(cutCtrl.getAuthoritativeMatchState().phase).toBe("LANCE_GRANDE");
    // Seat 0 cut Mus, so Seat 0 opens LANCE_GRANDE! Once Seat 0 passes, CPU Seat 1 acts
    expect(cutCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(0);
    await cutCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 6, action: { type: "LANCE_PASO", seat: 0 } });
    expect(cutCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    vi.advanceTimersByTime(600);
    expect(cutCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    vi.advanceTimersByTime(1500);
    expect(cutCtrl.getAuthoritativeMatchState().hand?.activeSeat).not.toBe(1);

    const chicaState: MatchState = {
      ...started,
      phase: "LANCE_CHICA",
      hand: {
        ...started.hand!,
        manoSeat: 1,
        musCorridoActive: false,
        activeSeat: 0,
        hands: {
          0: [card("oros", 1), card("copas", 4), card("espadas", 6), card("bastos", 7)],
          1: [card("copas", 1), card("espadas", 4), card("bastos", 6), card("oros", 7)],
          2: [card("espadas", 1), card("bastos", 4), card("oros", 6), card("copas", 7)],
          3: [card("bastos", 1), card("oros", 4), card("copas", 6), card("espadas", 7)],
        },
        currentBetting: { lance: "CHICA", eligibleSeats: [1, 2, 3, 0], activeSeat: 0, status: "NO_BET", attackingTeam: null, defendingResponses: {}, previousCommittedBet: 0, currentOffer: null, committedBet: 0, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 },
      },
    };

    const omitCtrl = createRestoredHost(lobby, chicaState, 5);
    await omitCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 6, action: { type: "LANCE_PASO", seat: 0 } });
    expect(omitCtrl.getAuthoritativeMatchState().phase).toBe("LANCE_PUNTO");
    const expectedOmitHoldMs = PASO_CLOSED_HOLD_MS + 2 * computeSingleDeclarationRoundMs(true, "NORMAL");
    vi.advanceTimersByTime(expectedOmitHoldMs - 60);
    expect(omitCtrl.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    vi.advanceTimersByTime(2200);
    expect(omitCtrl.getAuthoritativeMatchState().hand?.activeSeat).not.toBe(1);

    soundEffects.setMuted(false);
    expect(() => soundEffects.playForDomainEvents([
      { type: "MUS_SPOKEN", seat: 0, decision: "CORTAR_MUS" },
      { type: "PHASE_CHANGED", from: "SPEAK_MUS", to: "LANCE_GRANDE" },
    ])).not.toThrow();
    soundEffects.setMuted(true);

    // CPU partner (seat 2) waits for Human partner (seat 0) to emit a signal or speak Mus first
    const partnerWaitState: MatchState = {
      ...started, phase: "SPEAK_MUS",
      hand: {
        ...started.hand!, manoSeat: 2, musCorridoActive: false, signalsProhibited: false, activeSeat: 2,
        musResponses: { 0: null, 1: null, 2: null, 3: null },
        hands: { ...started.hand!.hands, 0: [card("oros", 1), card("copas", 4), card("espadas", 6), card("bastos", 7)] },
      },
    };
    const waitCtrl = createRestoredHost(lobby, partnerWaitState, 10);
    vi.advanceTimersByTime(10_000);
    expect(waitCtrl.getAuthoritativeMatchState().hand?.musResponses[2]).toBeNull();
    await waitCtrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 11, action: { type: "EMIT_SIGNAL", seat: 0, signal: "CIEGO" } });
    vi.advanceTimersByTime(3000);
    expect(waitCtrl.getAuthoritativeMatchState().hand?.musResponses[2]).not.toBeNull();

    seedCtrl.dispose();
    dealCtrl.dispose();
    cutCtrl.dispose();
    omitCtrl.dispose();
    waitCtrl.dispose();
  });
});
