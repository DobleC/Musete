import { describe, expect, it } from "vitest";
import { DEFAULT_ROOM_RULES, applyGameAction, computePhysicalAmarracos, createMatch } from "@musete/mus-engine";
import {
  BotProfileSchema,
  CardIdSchema,
  CardSchema,
  ClientMessageSchema,
  EngineDomainEventSchema,
  LobbyStateSchema,
  MatchStateSchema,
  PartialRoomRulesConfigSchema,
  PhysicalAmarracosStateSchema,
  RoomRulesConfigSchema,
  ServerMessageSchema,
  computeReconnectDelayMs,
  formatRoomPin,
} from "../src/index.js";

describe("Zod Network Protocol Schemas & Reconnect Helpers", () => {
  it("accepts the 40 legal Mus CardIds and rejects 8s, 9s, or malformed IDs", () => {
    expect(CardIdSchema.safeParse("oros_1").success).toBe(true);
    expect(CardIdSchema.safeParse("bastos_12").success).toBe(true);
    expect(CardIdSchema.safeParse("oros_8").success).toBe(false);
    expect(CardIdSchema.safeParse("copas_9").success).toBe(false);
    expect(CardIdSchema.safeParse("hearts_1").success).toBe(false);
  });

  it("validates ClientMessage payloads strictly at runtime", () => {
    const validJoin = ClientMessageSchema.safeParse({
      type: "JOIN_ROOM",
      pin: "4821",
      displayName: "Carlos",
      preferredSeat: 0,
    });
    expect(validJoin.success).toBe(true);

    // Reject 3-digit PIN
    expect(
      ClientMessageSchema.safeParse({
        type: "JOIN_ROOM",
        pin: "482",
        displayName: "Carlos",
      }).success
    ).toBe(false);

    // Reject illegal envido amount < 2
    expect(
      ClientMessageSchema.safeParse({
        type: "GAME_ACTION",
        seq: 1,
        action: { type: "LANCE_ENVIDO", seat: 0, amount: 1 },
      }).success
    ).toBe(false);

    // Accept valid discard action
    expect(
      ClientMessageSchema.safeParse({
        type: "GAME_ACTION",
        seq: 2,
        action: {
          type: "SUBMIT_DISCARD",
          seat: 2,
          cardIds: ["oros_4", "espadas_6"],
        },
      }).success
    ).toBe(true);
  });

  it("validates LobbyState and ServerMessage envelopes", () => {
    const lobby = {
      roomName: "Mesa de Musete",
      pin: "0407",
      hostSeat: 0 as const,
      rules: DEFAULT_ROOM_RULES,
      seats: {
        0: { kind: "HUMAN" as const, seat: 0 as const, displayName: "Anfitrión", connected: true, isHost: true },
        1: { kind: "BOT" as const, seat: 1 as const, displayName: "Bot 1", botProfile: "OPTIMA" as const },
        2: { kind: "BOT" as const, seat: 2 as const, displayName: "CPU 3", botProfile: "EXTREMA" as const },
        3: { kind: "EMPTY" as const, seat: 3 as const },
      },
    };
    expect(BotProfileSchema.safeParse("OPTIMA").success).toBe(true);
    expect(BotProfileSchema.safeParse("EXTREMA").success).toBe(true);
    expect(
      ClientMessageSchema.safeParse({
        type: "CONFIGURE_BOT_SEAT",
        seat: 2,
        botProfile: "EXTREMA",
      }).success
    ).toBe(true);
    expect(LobbyStateSchema.safeParse(lobby).success).toBe(true);

    const amarracos = computePhysicalAmarracos({ TEAM_A: 36, TEAM_B: 12 }, 40);
    expect(PhysicalAmarracosStateSchema.safeParse(amarracos).success).toBe(true);

    const welcomeMsg = {
      type: "WELCOME_SESSION" as const,
      assignedSeat: 0 as const,
      reconnectToken: "tok_1234567890abcdef",
      lobby,
      playerView: null,
    };
    expect(ServerMessageSchema.safeParse(welcomeMsg).success).toBe(true);
  });

  it("computes fast LAN reconnect backoff and formats 4-digit PINs", () => {
    expect(computeReconnectDelayMs(0)).toBe(0);
    expect(computeReconnectDelayMs(1)).toBe(250);
    expect(computeReconnectDelayMs(2)).toBe(500);
    expect(computeReconnectDelayMs(10)).toBe(3000);
    expect(formatRoomPin(7)).toBe("0007");
    expect(formatRoomPin(14821)).toBe("4821");
  });

  it("validates GP-6 domain events and defaults enablePerete=true for legacy snapshots", () => {
    const legacyRules = {
      deckMode: "8_REYES",
      targetScore: 40,
      gamesPerVaca: 3,
      enableLaReal: false,
      enableMusCorridoFirstHand: true,
      signalsMode: "PRESENCIAL_FISICO",
    };
    const parsedLegacy = RoomRulesConfigSchema.parse(legacyRules);
    expect(parsedLegacy.enablePerete).toBe(true);
    expect(PartialRoomRulesConfigSchema.safeParse({ enablePerete: true }).success).toBe(true);

    const events = [
      {
        type: "HAND_DEALT",
        handNumber: 1,
        manoSeat: 0,
        dealerSeat: 3,
        cutterSeat: 2,
        isMusCorrido: true,
      },
      { type: "PERETE_FORCED_MUS", seats: [1, 3] },
      { type: "DISCARD_SUBMITTED", seat: 2, count: 3 },
      {
        type: "DISCARD_COMPLETED",
        counts: { 0: 1, 1: 2, 2: 3, 3: 4 },
        recycledDeck: false,
        dealerSeat: 3,
      },
      { type: "LANCE_PASO_SPOKEN", lance: "GRANDE", seat: 0 },
      {
        type: "LANCE_OMITTED",
        lance: "PARES",
        reason: "NONE_ELIGIBLE",
        eligibleTeam: null,
        nextTarget: "JUEGO",
      },
      {
        type: "LANCE_OMITTED",
        lance: "JUEGO",
        reason: "SINGLE_TEAM_ELIGIBLE",
        eligibleTeam: "TEAM_A",
        nextTarget: "HAND_SHOWDOWN",
      },
    ];

    for (const ev of events) {
      expect(EngineDomainEventSchema.safeParse(ev).success).toBe(true);
    }
    expect(
      EngineDomainEventSchema.safeParse({ type: "DISCARD_SUBMITTED", seat: 0, count: 0 }).success
    ).toBe(true);
    expect(
      EngineDomainEventSchema.safeParse({ type: "DISCARD_SUBMITTED", seat: 0, count: 5 }).success
    ).toBe(false);
  });

  it("enforces CardSchema id===suit_faceValue, seq safe-integer ceiling, and MatchStateSchema Perete fields", () => {
    expect(CardSchema.safeParse({ id: "oros_12", suit: "oros", faceValue: 12 }).success).toBe(true);
    expect(CardSchema.safeParse({ id: "oros_12", suit: "bastos", faceValue: 1 }).success).toBe(false);

    expect(
      ClientMessageSchema.safeParse({
        type: "GAME_ACTION",
        seq: Number.MAX_SAFE_INTEGER,
        action: { type: "START_MATCH" },
      }).success
    ).toBe(false);

    const started = applyGameAction(createMatch({ rngSeed: 123 }), { type: "START_MATCH" });
    if (!started.ok) throw new Error(started.message);
    const withPerete = {
      ...started.state,
      hand: {
        ...started.state.hand!,
        peretePrioritySeats: [2 as const],
        pereteForcedMus: true,
      },
    };
    const validated = MatchStateSchema.parse(withPerete);
    expect(validated.hand?.peretePrioritySeats).toEqual([2]);
    expect(validated.hand?.pereteForcedMus).toBe(true);
    expect(validated.rngState).toHaveLength(8);
  });
});
