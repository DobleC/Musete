import { loadMusEngine } from "./cpu-arena/ts-loader-hook.mjs";

const { applyGameAction, createMatch, DEFAULT_ROOM_RULES } = await loadMusEngine();

export const HOST_SNAPSHOT_STORAGE_KEY = "musete:host-match-snapshot:v1";

function card(suit, faceValue) {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function createBaseLobby(pin = "6385") {
  return {
    roomName: "Musete",
    pin,
    hostSeat: 0,
    rules: {
      ...DEFAULT_ROOM_RULES,
      signalsMode: "DIGITAL_TACTIL",
      enableMusCorridoFirstHand: true,
      enableLaReal: true,
      enablePerete: true,
    },
    seats: {
      0: { kind: "HUMAN", seat: 0, displayName: "Carlos", connected: true, isHost: true },
      1: { kind: "HUMAN", seat: 1, displayName: "Laura", connected: true, isHost: false },
      2: { kind: "HUMAN", seat: 2, displayName: "Paloma", connected: true, isHost: false },
      3: { kind: "HUMAN", seat: 3, displayName: "Jimena", connected: true, isHost: false },
    },
  };
}

function wrapSnapshot(matchState, seq = 14) {
  return {
    version: 1,
    savedAt: Date.now(),
    seq,
    lobby: createBaseLobby(),
    matchState,
    seatTokens: {
      0: "reconnect-token-seat-0-musete",
      1: "reconnect-token-seat-1-musete",
      2: "reconnect-token-seat-2-musete",
      3: "reconnect-token-seat-3-musete",
    },
    lastProcessedSeqBySeat: { 0: seq, 1: seq, 2: seq, 3: seq },
  };
}

function createStartedMatch(rngSeed, overrides = {}) {
  const m0 = createMatch({
    config: { ...DEFAULT_ROOM_RULES, signalsMode: "DIGITAL_TACTIL" },
    rngSeed,
  });
  const res = applyGameAction(m0, { type: "START_MATCH" });
  if (!res.ok || !res.state.hand) throw new Error("Failed to start base match");
  return {
    ...res.state,
    ...overrides,
    hand: {
      ...res.state.hand,
      ...(overrides.hand ?? {}),
    },
  };
}

/**
 * Escenario 04: Habla de Mus en Mano 2 · Juego 1 (12 - 9 piedras en mesa).
 * Mano de Carlos: 3 Reyes + As de Oros (oros_12, copas_12, espadas_3, oros_1).
 */
export function buildScenario04MusSpeakSnapshot() {
  const state = createStartedMatch(918273, {
    gameNumber: 1,
    scores: { TEAM_A: 12, TEAM_B: 9 },
    gamesWon: { TEAM_A: 0, TEAM_B: 0 },
    vacasWon: { TEAM_A: 0, TEAM_B: 0 },
    hand: {
      handNumber: 2,
      manoSeat: 0,
      musCorridoActive: false,
      signalsProhibited: false,
      activeSeat: 0,
      musResponses: { 0: null, 1: null, 2: "MUS", 3: null },
      hands: {
        0: [card("oros", 12), card("copas", 12), card("espadas", 3), card("oros", 1)],
        1: [card("bastos", 11), card("oros", 7), card("copas", 5), card("espadas", 2)],
        2: [card("espadas", 12), card("bastos", 12), card("copas", 10), card("oros", 2)],
        3: [card("oros", 11), card("copas", 7), card("bastos", 6), card("espadas", 4)],
      },
    },
  });
  return wrapSnapshot(state, 18);
}

/**
 * Escenario 05: Envite fuerte a La Grande en Mano 4 · Juego 2 (27 - 23 piedras en mesa).
 * Mano de Carlos: Duples Gallegos de Reyes y Cerdos (espadas_12, bastos_12, oros_3, copas_3).
 */
export function buildScenario05EnviteGrandeSnapshot() {
  const state = createStartedMatch(445566, {
    gameNumber: 2,
    scores: { TEAM_A: 27, TEAM_B: 23 },
    gamesWon: { TEAM_A: 1, TEAM_B: 0 },
    vacasWon: { TEAM_A: 0, TEAM_B: 0 },
    phase: "LANCE_GRANDE",
    hand: {
      handNumber: 4,
      manoSeat: 1,
      musCorridoActive: false,
      signalsProhibited: false,
      activeSeat: 0,
      musResponses: { 0: "MUS", 1: "CORTAR_MUS", 2: "MUS", 3: null },
      hands: {
        0: [card("espadas", 12), card("bastos", 12), card("oros", 3), card("copas", 3)],
        1: [card("oros", 12), card("oros", 11), card("espadas", 11), card("bastos", 7)],
        2: [card("copas", 12), card("espadas", 10), card("oros", 6), card("bastos", 1)],
        3: [card("bastos", 11), card("copas", 11), card("espadas", 7), card("oros", 5)],
      },
      currentBetting: {
        lance: "GRANDE",
        eligibleSeats: [1, 2, 3, 0],
        activeSeat: 0,
        status: "AWAITING_DEFENSE",
        attackingTeam: "TEAM_B",
        defendingResponses: { "2": "NO_QUIERO" },
        previousCommittedBet: 5,
        currentOffer: 12,
        committedBet: 5,
        dejadaWinnerTeam: null,
        dejadaPointsAwarded: 0,
      },
    },
  });
  return wrapSnapshot(state, 31);
}

/**
 * Escenario 06: Recuento completo de los 4 lances con La Rebonita, Solomillo y Duples.
 */
export function buildScenario06ShowdownSnapshot() {
  const hands = {
    0: [card("bastos", 7), card("espadas", 7), card("copas", 7), card("oros", 10)],
    1: [card("oros", 12), card("copas", 12), card("espadas", 12), card("bastos", 1)],
    2: [card("bastos", 12), card("oros", 3), card("copas", 11), card("espadas", 11)],
    3: [card("oros", 1), card("copas", 1), card("espadas", 2), card("bastos", 5)],
  };
  const state = createStartedMatch(778899, {
    gameNumber: 2,
    scores: { TEAM_A: 40, TEAM_B: 31 },
    gamesWon: { TEAM_A: 2, TEAM_B: 0 },
    vacasWon: { TEAM_A: 1, TEAM_B: 0 },
    phase: "HAND_SHOWDOWN",
    hand: {
      handNumber: 5,
      manoSeat: 0,
      musCorridoActive: false,
      signalsProhibited: false,
      activeSeat: null,
      hands,
      paresDeclarations: { 0: true, 1: true, 2: true, 3: true },
      juegoDeclarations: { 0: true, 1: true, 2: true, 3: false },
      currentBetting: null,
      completedLances: {
        GRANDE: { lance: "GRANDE", resolution: "QUIERO", committedBet: 4, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 },
        CHICA: { lance: "CHICA", resolution: "PASS", committedBet: 1, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 },
        PARES: { lance: "PARES", resolution: "QUIERO", committedBet: 5, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 },
        JUEGO: { lance: "JUEGO", resolution: "QUIERO", committedBet: 6, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 },
      },
      showdown: {
        kind: "NORMAL_SETTLEMENT",
        steps: [
          { lance: "GRANDE", winningTeam: "TEAM_B", winningSeat: 1, pointsAwarded: 4, reason: "Envite visto a Grande (4 piedras)", gameClosedHere: false },
          { lance: "CHICA", winningTeam: "TEAM_B", winningSeat: 3, pointsAwarded: 1, reason: "Chica en paso (1 piedra)", gameClosedHere: false },
          { lance: "PARES", winningTeam: "TEAM_A", winningSeat: 2, pointsAwarded: 9, reason: "Envite (5) + Duples (4 piedras)", gameClosedHere: false },
          { lance: "JUEGO", winningTeam: "TEAM_A", winningSeat: 0, pointsAwarded: 9, reason: "Envite (6) + La Rebonita 31 (3 piedras)", gameClosedHere: true },
        ],
        revealedHands: hands,
        ordagoLance: null,
        gameWinnerTeam: "TEAM_A",
        preShowdownScores: { TEAM_A: 28, TEAM_B: 26 },
      },
    },
  });
  return wrapSnapshot(state, 45);
}

/**
 * Escenario 07: Cajón de señas táctiles con 3 señas válidas iluminadas simultáneamente:
 * Mano de Carlos: 2 Reyes + 2 Pitos = Duples y 31 (La Una) -> copas_12, bastos_3, oros_1, espadas_2 (10+10+1+1 = 22... para 31: 3 Reyes + As = 31!).
 * Con 3 Reyes + As (copas_12, bastos_3, oros_11, oros_1 -> 10+10+10+1 = 31 + Medias + 2 Reyes/Pitos):
 * Con 2 Reyes + Caballo + As (copas_12, bastos_3, oros_11, oros_1) -> 2 Reyes (sí, dos 12/3) + 31 (La Una) (sí, 10+10+10+1=31).
 */
export function buildScenario07SignalsSnapshot() {
  const state = createStartedMatch(334411, {
    gameNumber: 3,
    scores: { TEAM_A: 18, TEAM_B: 21 },
    gamesWon: { TEAM_A: 1, TEAM_B: 1 },
    vacasWon: { TEAM_A: 0, TEAM_B: 0 },
    phase: "SPEAK_MUS",
    hand: {
      handNumber: 3,
      manoSeat: 0,
      musCorridoActive: false,
      signalsProhibited: false,
      activeSeat: 0,
      musResponses: { 0: null, 1: null, 2: null, 3: null },
      hands: {
        0: [card("copas", 12), card("bastos", 3), card("oros", 11), card("oros", 1)],
        1: [card("espadas", 12), card("oros", 7), card("copas", 6), card("bastos", 4)],
        2: [card("oros", 12), card("espadas", 3), card("copas", 10), card("espadas", 1)],
        3: [card("bastos", 11), card("copas", 7), card("espadas", 5), card("oros", 4)],
      },
    },
    lastSignal: {
      fromSeat: 2,
      signal: "TREINTA_Y_UNA",
      interceptedBySeat: null,
    },
  });
  return wrapSnapshot(state, 52);
}
