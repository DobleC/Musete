import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_RULES,
  applyGameAction,
  chooseBotActionForSeat,
  chooseBotDiscardForSeat,
  compareJuegoHands,
  computeOptimalLanceEquity,
  createMatch,
  detectCastizoHandBadge,
  detectCastizoHandLabel,
  getTeamOfSeat,
  isLaRealHand,
  isLaRebonitaCards,
  isMusNegroHand,
  isPereteCards,
  selectOptimalCpuDiscards,
  type BotProfile,
  type Card,
  type MusFaceValue,
  type PlayerHand,
  type RoomRulesConfig,
  type Suit,
} from "../src/index.js";

function c(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function h(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  return [c("oros", v1), c("copas", v2), c("espadas", v3), c("bastos", v4)];
}

describe("T-GP-6.2: La Rebonita, El Perete, Castizo Hand Badges & Parallel Optimal CPUs", () => {
  it("recognizes all 21 Castizo named hands with 4 -> 3 -> 2 card priority and Mus Negro", () => {
    const rebonita: PlayerHand = [c("bastos", 7), c("espadas", 7), c("copas", 7), c("oros", 10)];
    const fakeRebonitaSuit: PlayerHand = [c("oros", 7), c("espadas", 7), c("copas", 7), c("oros", 10)];

    expect(isLaRebonitaCards(rebonita)).toBe(true);
    expect(isLaRebonitaCards(fakeRebonitaSuit)).toBe(false);
    expect(isLaRealHand(rebonita, { ...DEFAULT_ROOM_RULES, enableLaReal: true })).toBe(true);
    expect(isLaRealHand(fakeRebonitaSuit, { ...DEFAULT_ROOM_RULES, enableLaReal: true })).toBe(false);

    const cases: ReadonlyArray<{ hand: PlayerHand; id: string; label: string }> = [
      { hand: rebonita, id: "LA_REBONITA", label: "Real verdadera" },
      { hand: fakeRebonitaSuit, id: "LA_REAL_GITANA", label: "Real gitana" },
      { hand: h(7, 7, 7, 11), id: "LA_REAL_GITANA", label: "Real gitana" },
      { hand: h(7, 7, 7, 12), id: "LA_REAL_GITANA", label: "Real gitana" },
      { hand: h(12, 3, 12, 3), id: "BARCO", label: "Piara" },
      { hand: h(1, 2, 1, 2), id: "PERRERA", label: "Perrera" },
      { hand: h(11, 11, 11, 11), id: "EL_BANCO_BILBAO", label: "El Banco Bilbao" },
      { hand: h(12, 3, 12, 2), id: "SOLOMILLO", label: "Solomillo" },
      { hand: h(1, 2, 1, 3), id: "BESUGO", label: "Besugo" },
      { hand: h(10, 10, 10, 2), id: "CORDOBESES", label: "Cordobeses" },
      { hand: h(12, 3, 1, 2), id: "DUPLES_GALLEGOS", label: "Duples Gallegos" },
      { hand: h(12, 3, 11, 11), id: "DUPLES_CASTELLANOS", label: "Duples Castellanos" },
      { hand: h(12, 12, 10, 10), id: "DUPLES_VASCOS", label: "Duples Vascos" },
      { hand: h(12, 11, 10, 2), id: "LA_LEY_DEL_MUS", label: "La Ley del Mus" },
      { hand: h(10, 11, 7, 4), id: "JUEGO_JESUSIANO", label: "Juego Jesusiano" },
      { hand: h(10, 11, 6, 5), id: "JUEGO_JESUSIANO", label: "Juego Jesusiano" },
      { hand: h(12, 11, 1, 2), id: "LA_JUGADA_LADRONA", label: "La jugada ladrona" },
      { hand: h(4, 5, 6, 7), id: "EL_PERETE", label: "El Perete" },
      { hand: h(3, 11, 4, 2), id: "EQUIDISTANTE", label: "Equidistante" },
      { hand: h(12, 11, 10, 7), id: "LAS_DE_MADRID", label: "Las de Madrid" },
      { hand: h(11, 11, 11, 5), id: "EL_BANCO_BILBAO", label: "El Banco Bilbao" },
      { hand: h(4, 4, 4, 6), id: "DEL_SASTRE", label: "Del sastre" },
      { hand: h(12, 11, 10, 5), id: "ESCOPETA_PERRO_Y_GATO", label: "Escopeta, perro y gato" },
      { hand: h(12, 11, 6, 5), id: "ESCOPETA_Y_PERRO", label: "Escopeta y perro" },
      { hand: h(10, 10, 6, 5), id: "BOTICARIAS", label: "Boticarias" },
      { hand: h(1, 2, 6, 5), id: "TORIBIO", label: "Toribio" },
    ];

    for (const entry of cases) {
      const badge = detectCastizoHandBadge(entry.hand, DEFAULT_ROOM_RULES);
      expect(badge).toMatchObject({ id: entry.id, label: entry.label });
      expect(detectCastizoHandLabel(entry.hand, DEFAULT_ROOM_RULES)).toBe(entry.label);
    }
    expect(detectCastizoHandBadge(h(10, 7, 6, 4), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(12, 12, 11, 5), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(12, 12, 11, 10), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(12, 11, 11, 10), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(12, 11, 11, 5), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(12, 3, 12, 11), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(10, 10, 10, 5), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(10, 10, 10, 10), DEFAULT_ROOM_RULES)).toBeNull();
    expect(detectCastizoHandBadge(h(1, 2, 1, 5), DEFAULT_ROOM_RULES)).toBeNull();

    expect(isPereteCards(h(7, 4, 6, 5))).toBe(true);
    expect(isPereteCards(h(7, 5, 5, 4))).toBe(false);
    expect(isMusNegroHand(h(10, 7, 6, 5), DEFAULT_ROOM_RULES)).toBe(true);
    expect(isMusNegroHand(h(12, 7, 6, 5), DEFAULT_ROOM_RULES)).toBe(false);
    expect(isMusNegroHand(h(11, 10, 7, 4), DEFAULT_ROOM_RULES)).toBe(false); // 31 Juego
  });

  it("gives priority turn to Perete holder after deal/replenish and forces DISCARD (0..4 cards) if they speak MUS", () => {
    // 1. Find deterministic seed dealing 4-5-6-7 to at least one seat
    let pereteSeed = -1;
    let pereteSeat: 0 | 1 | 2 | 3 = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      const m = createMatch({
        rngSeed: seed,
        initialManoSeat: 0,
        config: { enablePerete: true, enableMusCorridoFirstHand: false },
      });
      const res = applyGameAction(m, { type: "START_MATCH" });
      const pereteEv = res.ok
        ? res.events.find((ev) => ev.type === "PERETE_FORCED_MUS")
        : undefined;
      if (res.ok && pereteEv && pereteEv.seats[0] !== 0) {
        pereteSeed = seed;
        pereteSeat = pereteEv.seats[0]!;
        // Stays in SPEAK_MUS, but the Perete holder speaks FIRST ahead of Mano!
        expect(res.state.phase).toBe("SPEAK_MUS");
        expect(res.state.hand?.activeSeat).toBe(pereteSeat);
        break;
      }
    }
    expect(pereteSeed).toBeGreaterThan(0);

    const dealt = applyGameAction(
      createMatch({
        rngSeed: pereteSeed,
        initialManoSeat: 0,
        config: { enablePerete: true, enableMusCorridoFirstHand: false },
      }),
      { type: "START_MATCH" }
    );
    if (!dealt.ok) throw new Error(dealt.message);

    // Non-Perete Mano (seat 0) cannot act while Perete holder has priority turn
    expect(
      applyGameAction(dealt.state, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" }).ok
    ).toBe(false);

    // 2. Perete holder can choose to CUT (CORTAR_MUS) -> starts LANCE_GRANDE
    const cutByPerete = applyGameAction(dealt.state, {
      type: "SPEAK_MUS",
      seat: pereteSeat,
      decision: "CORTAR_MUS",
    });
    expect(cutByPerete.ok && cutByPerete.state.phase).toBe("LANCE_GRANDE");

    // 3. If Perete holder chooses MUS -> immediately forces DISCARD for everyone (nobody can cut)
    const musByPerete = applyGameAction(dealt.state, {
      type: "SPEAK_MUS",
      seat: pereteSeat,
      decision: "MUS",
    });
    expect(musByPerete.ok).toBe(true);
    if (!musByPerete.ok) return;
    expect(musByPerete.state.phase).toBe("DISCARD");
    expect(musByPerete.state.hand?.pereteForcedMus).toBe(true);

    // 4. In a Perete-forced DISCARD, other players can discard 0 cards (and draw 0 cards)
    let st = musByPerete.state;
    const originalHand0 = st.hand!.hands[0];
    for (const s of [0, 1, 2, 3] as const) {
      const cardIds = s === pereteSeat ? st.hand!.hands[s].map((card) => card.id) : [];
      const r = applyGameAction(st, { type: "SUBMIT_DISCARD", seat: s, cardIds });
      if (!r.ok) throw new Error(r.message);
      st = r.state;
    }
    expect(st.phase).toBe("SPEAK_MUS");
    if (pereteSeat !== 0) {
      expect(st.hand?.hands[0]).toEqual(originalHand0);
    }
  });

  it("adapts Optimal CPU to exact La Rebonita suits (1/16 rival weight + 3-of-4 keep) and parallel seat queries", () => {
    const withLaReal: RoomRulesConfig = { ...DEFAULT_ROOM_RULES, enableLaReal: true };
    const exactRebonita: PlayerHand = [c("bastos", 7), c("espadas", 7), c("copas", 7), c("oros", 10)];
    const other31: PlayerHand = [c("oros", 7), c("espadas", 7), c("copas", 7), c("oros", 10)];
    expect(compareJuegoHands(exactRebonita, other31, withLaReal)).toBeGreaterThan(0);

    // Postre Juego equity: exact La Rebonita must strictly exceed non-Rebonita 10-7-7-7
    const mkJuegoView = (myHand: PlayerHand) => ({
      config: withLaReal,
      phase: "LANCE_JUEGO" as const,
      scores: { TEAM_A: 10, TEAM_B: 10 },
      seat: 3 as const,
      manoSeat: 0 as const,
      myHand,
      currentBetting: {
        lance: "JUEGO" as const,
        eligibleSeats: [0, 1, 2, 3] as const,
        activeSeat: 3 as const,
        status: "NO_BET" as const,
        attackingTeam: null,
        defendingResponses: {},
        previousCommittedBet: 0,
        currentOffer: null,
        committedBet: 0,
        dejadaWinnerTeam: null,
        dejadaPointsAwarded: 0,
      },
      decisionSeed: 1,
    });
    const eqReal = computeOptimalLanceEquity(mkJuegoView(exactRebonita), "JUEGO").equity;
    const eqNonReal = computeOptimalLanceEquity(mkJuegoView(other31), "JUEGO").equity;
    expect(eqReal).toBeGreaterThan(0.99);
    expect(eqReal).toBeGreaterThan(eqNonReal);

    // 3 of 4 exact La Rebonita pieces -> keeps all 3 and drops only the 4th card
    const threePieces: PlayerHand = [c("bastos", 7), c("espadas", 7), c("oros", 10), c("copas", 4)];
    const wrongSuits: PlayerHand = [c("oros", 7), c("espadas", 7), c("copas", 10), c("copas", 4)];
    expect(
      selectOptimalCpuDiscards({
        config: withLaReal,
        phase: "DISCARD",
        scores: { TEAM_A: 0, TEAM_B: 0 },
        seat: 2,
        myHand: threePieces,
        currentBetting: null,
        decisionSeed: 5,
      })
    ).toEqual(["copas_4"]);
    expect(
      selectOptimalCpuDiscards({
        config: withLaReal,
        phase: "DISCARD",
        scores: { TEAM_A: 0, TEAM_B: 0 },
        seat: 2,
        myHand: wrongSuits,
        currentBetting: null,
        decisionSeed: 5,
      }).length
    ).toBeGreaterThan(1);

    // 200 matches with enableLaReal + enablePerete + out-of-order parallel chooseBotActionForSeat
    const profiles: readonly BotProfile[] = ["OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"];
    for (let i = 1; i <= 200; i++) {
      let s = createMatch({
        rngSeed: i * 104729,
        initialManoSeat: (i % 4) as 0 | 1 | 2 | 3,
        config: {
          deckMode: i % 3 === 0 ? "4_REYES" : "8_REYES",
          targetScore: i % 4 === 0 ? 30 : 40,
          gamesPerVaca: 3,
          enableLaReal: true,
          enablePerete: true,
          enableMusCorridoFirstHand: i % 2 === 0,
        },
      });
      const stRes = applyGameAction(s, { type: "START_MATCH" });
      if (!stRes.ok) throw new Error(stRes.message);
      s = stRes.state;

      let guard = 0;
      while (s.matchWinnerTeam === null) {
        guard++;
        if (guard > 6000) throw new Error(`Guard exceeded on match ${i}`);
        if (s.phase === "DISCARD" && s.hand) {
          // Reverse order [3, 2, 1, 0] to exercise chooseBotDiscardForSeat out-of-order
          const seat = ([3, 2, 1, 0] as const).find((k) => s.hand!.pendingDiscards[k] === null)!;
          const prof = getTeamOfSeat(seat) === "TEAM_A" ? "OPTIMA" : profiles[i % profiles.length]!;
          const act = chooseBotDiscardForSeat(s, seat, prof);
          expect(act).not.toBeNull();
          const step = applyGameAction(s, act!);
          if (!step.ok) throw new Error(`${step.errorCode}: ${step.message}`);
          if (s.phase === "DISCARD" && step.state.phase === "DISCARD" && step.state.hand?.pendingDiscards[seat] !== null) {
            expect(chooseBotActionForSeat(step.state, seat, prof)).toBeNull();
          }
          s = step.state;
        } else {
          const seat = s.hand?.activeSeat ?? 0;
          const prof = getTeamOfSeat(seat) === "TEAM_A" ? "OPTIMA" : profiles[i % profiles.length]!;
          const act = chooseBotActionForSeat(s, seat, prof);
          if (!act) throw new Error(`Expected action in ${s.phase}`);
          const step = applyGameAction(s, act);
          if (!step.ok) throw new Error(`${step.errorCode}: ${step.message}`);
          s = step.state;
        }
      }
      expect(s.matchWinnerTeam).not.toBeNull();
    }
  });
});
