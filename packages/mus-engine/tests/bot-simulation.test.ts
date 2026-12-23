import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_RULES,
  applyGameAction,
  chooseBotActionForMatchState,
  chooseBotActionFromView,
  createMatch,
  getSpeakingOrder,
  getTeamOfSeat,
  selectOptimalCpuDiscards,
  shouldOptimalCpuCutMus,
  type BotProfile,
  type Card,
  type MatchState,
  type MusFaceValue,
  type PlayerHand,
  type Suit,
} from "../src/index.js";

const PROFILES: readonly BotProfile[] = ["PRUDENTE", "ESTANDAR", "FAROLERO", "OPTIMA", "EXTREMA"];

function card(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function hand(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  return [card("oros", v1), card("copas", v2), card("espadas", v3), card("bastos", v4)];
}

function playFullMatch(
  seed: number,
  initialManoSeat: 0 | 1 | 2 | 3,
  deckMode: "8_REYES" | "4_REYES",
  targetScore: 30 | 40,
  teamAProfile: BotProfile,
  teamBProfile: BotProfile
): MatchState {
  let state = createMatch({
    rngSeed: seed,
    initialManoSeat,
    config: {
      ...DEFAULT_ROOM_RULES,
      deckMode,
      targetScore,
      gamesPerVaca: 3,
      enableMusCorridoFirstHand: true,
    },
  });

  const started = applyGameAction(state, { type: "START_MATCH" });
  if (!started.ok) throw new Error(started.message);
  state = started.state;

  let safetySteps = 0;
  while (state.phase !== "MATCH_FINISHED") {
    safetySteps++;
    if (safetySteps > 5000) {
      throw new Error(`Seed ${seed} exceeded 5000 transitions in phase ${state.phase}`);
    }
    const seatIdx =
      state.phase === "DISCARD" && state.hand
        ? (getSpeakingOrder(state.hand.manoSeat).find(
            (s) => state.hand!.pendingDiscards[s] === null
          ) ?? 0)
        : (state.hand?.activeSeat ?? 0);
    const profile = getTeamOfSeat(seatIdx) === "TEAM_A" ? teamAProfile : teamBProfile;
    const action = chooseBotActionForMatchState(state, profile);
    if (!action) throw new Error(`Expected bot action in phase ${state.phase}`);
    const step = applyGameAction(state, action);
    if (!step.ok) {
      throw new Error(`Illegal ${profile} action: ${step.errorCode} - ${step.message}`);
    }
    state = step.state;
  }

  return state;
}

describe("500-Match Automated Bot Stress Simulation & OPTIMA Benchmark", () => {
  it("completes 500 full multi-game matches across all 5 profiles with 0 illegal moves", () => {
    let teamAWins = 0;
    let teamBWins = 0;

    for (let i = 1; i <= 500; i++) {
      let state = createMatch({
        rngSeed: i * 7919,
        initialManoSeat: (i % 4) as 0 | 1 | 2 | 3,
        config: {
          deckMode: i % 5 === 0 ? "4_REYES" : "8_REYES",
          targetScore: i % 4 === 0 ? 30 : 40,
          gamesPerVaca: 3,
          enableLaReal: i % 10 === 0,
          enablePerete: i % 12 === 0,
          enableMusCorridoFirstHand: i % 3 !== 0,
        },
      });

      const startRes = applyGameAction(state, { type: "START_MATCH" });
      expect(startRes.ok).toBe(true);
      if (!startRes.ok) throw new Error(startRes.message);
      state = startRes.state;

      let safetySteps = 0;
      while (state.phase !== "MATCH_FINISHED") {
        safetySteps++;
        if (safetySteps > 5000) {
          throw new Error(`Match ${i} exceeded 5000 transitions in phase ${state.phase}`);
        }

        const seatIdx =
      state.phase === "DISCARD" && state.hand
        ? (getSpeakingOrder(state.hand.manoSeat).find(
            (s) => state.hand!.pendingDiscards[s] === null
          ) ?? 0)
        : (state.hand?.activeSeat ?? 0);
        const profile = PROFILES[(i + seatIdx) % PROFILES.length] ?? "ESTANDAR";
        const botAction = chooseBotActionForMatchState(state, profile);
        expect(botAction).not.toBeNull();
        if (!botAction) break;

        const step = applyGameAction(state, botAction);
        if (!step.ok) {
          throw new Error(
            `Bot (${profile}) produced illegal action in match ${i} (${state.phase}): ${JSON.stringify(botAction)} -> ${step.errorCode}: ${step.message}`
          );
        }
        state = step.state;
      }

      expect(state.matchWinnerTeam).not.toBeNull();
      if (state.matchWinnerTeam === "TEAM_A") teamAWins++;
      else teamBWins++;
    }

    expect(teamAWins + teamBWins).toBe(500);
    expect(teamAWins).toBeGreaterThan(150);
    expect(teamBWins).toBeGreaterThan(150);
  });

  it("applies game-theoretic discards, Mus Corrido cuts, and strict anti-cheat signals", () => {
    const viewFor = (myHand: PlayerHand) => ({
      config: DEFAULT_ROOM_RULES,
      phase: "DISCARD" as const,
      scores: { TEAM_A: 0, TEAM_B: 0 },
      seat: 0 as const,
      myHand,
      currentBetting: null,
      decisionSeed: 7,
    });

    // 1. 3 Kings + middle card -> discards only the non-King to draw for 31 / 4th King
    expect(selectOptimalCpuDiscards(viewFor(hand(12, 3, 12, 5)))).toEqual(["bastos_5"]);
    // 2. 2 Kings + Pito + 6 in 8_REYES -> keeps [12, 3, 2] (=21 pts) and discards only 6
    expect(selectOptimalCpuDiscards(viewFor(hand(12, 3, 2, 6)))).toEqual(["bastos_6"]);
    // 3. King + weak pair of 5s in 8_REYES -> breaks the weak pair to draw 3 cards around King
    expect(selectOptimalCpuDiscards(viewFor(hand(12, 5, 5, 4)))).toHaveLength(3);

    // 4. Partner signal TREINTA_Y_UNA triggers immediate cut, while un-intercepted rival signal never leaks
    const weakHand = hand(7, 6, 5, 4);
    expect(
      shouldOptimalCpuCutMus({
        ...viewFor(weakHand),
        phase: "SPEAK_MUS",
        seat: 2,
        manoSeat: 0,
        partnerSignal: "TREINTA_Y_UNA",
      })
    ).toBe(true);

    let started = createMatch({
      rngSeed: 99,
      config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false, signalsMode: "DIGITAL_TACTIL" },
    });
    const r = applyGameAction(started, { type: "START_MATCH" });
    if (!r.ok) throw new Error(r.message);
    started = {
      ...r.state,
      hand: { ...r.state.hand!, hands: { ...r.state.hand!.hands, 0: weakHand } },
      lastSignal: { fromSeat: 1, signal: "TREINTA_Y_UNA", interceptedBySeat: null },
    };
    expect(chooseBotActionForMatchState(started, "OPTIMA")).toEqual({
      type: "SPEAK_MUS",
      seat: 0,
      decision: "MUS",
    });

    // Backward compatibility with minimal BotTurnView fields
    expect(
      chooseBotActionFromView(
        { ...viewFor(hand(12, 3, 11, 1)), phase: "SPEAK_MUS", seat: 1, decisionSeed: 11 },
        "OPTIMA"
      )
    ).toEqual({ type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" });
  });

  it("achieves > 56% mirror-match vaca win-rate against ESTANDAR across 128 mirrored vacas", () => {
    let optimaWins = 0;
    const seeds = 64;

    for (let s = 1; s <= seeds; s++) {
      const seed = s * 49157 + 13;
      const mano = (s % 4) as 0 | 1 | 2 | 3;
      const deckMode = s % 4 === 0 ? "4_REYES" : "8_REYES";
      const targetScore = s % 3 === 0 ? 30 : 40;

      const matchA = playFullMatch(seed, mano, deckMode, targetScore, "OPTIMA", "ESTANDAR");
      const matchB = playFullMatch(seed, mano, deckMode, targetScore, "ESTANDAR", "OPTIMA");

      if (matchA.matchWinnerTeam === "TEAM_A") optimaWins++;
      if (matchB.matchWinnerTeam === "TEAM_B") optimaWins++;
    }

    const totalVacas = seeds * 2;
    const winRate = optimaWins / totalVacas;
    expect(totalVacas).toBe(128);
    expect(winRate).toBeGreaterThan(0.56);
  });
});
