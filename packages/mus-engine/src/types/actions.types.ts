import type { CardId } from "./cards.types.js";
import type {
  LanceId,
  MatchPhase,
  MatchState,
  SeatIndex,
  SignalCode,
  TeamId,
} from "./state.types.js";

export type GameAction =
  | { readonly type: "START_MATCH" }
  | { readonly type: "SPEAK_MUS"; readonly seat: SeatIndex; readonly decision: "MUS" | "CORTAR_MUS" }
  | { readonly type: "SUBMIT_DISCARD"; readonly seat: SeatIndex; readonly cardIds: readonly CardId[] }
  | { readonly type: "LANCE_PASO"; readonly seat: SeatIndex }
  | { readonly type: "LANCE_ENVIDO"; readonly seat: SeatIndex; readonly amount: number }
  | { readonly type: "LANCE_REENVIDO"; readonly seat: SeatIndex; readonly amount: number }
  | { readonly type: "LANCE_ORDAGO"; readonly seat: SeatIndex }
  | { readonly type: "LANCE_QUIERO"; readonly seat: SeatIndex }
  | { readonly type: "LANCE_NO_QUIERO"; readonly seat: SeatIndex }
  | { readonly type: "EMIT_SIGNAL"; readonly seat: SeatIndex; readonly signal: SignalCode }
  | { readonly type: "INTERCEPT_SIGNAL"; readonly seat: SeatIndex }
  | { readonly type: "CONTINUE_AFTER_SHOWDOWN" };

export type EngineDomainEvent =
  | {
      readonly type: "HAND_DEALT";
      readonly handNumber: number;
      readonly manoSeat: SeatIndex;
      readonly dealerSeat: SeatIndex;
      readonly cutterSeat: SeatIndex;
      readonly isMusCorrido: boolean;
    }
  | { readonly type: "PERETE_FORCED_MUS"; readonly seats: readonly SeatIndex[] }
  | { readonly type: "MUS_SPOKEN"; readonly seat: SeatIndex; readonly decision: "MUS" | "CORTAR_MUS" }
  | { readonly type: "DISCARD_SUBMITTED"; readonly seat: SeatIndex; readonly count: number }
  | {
      readonly type: "DISCARD_COMPLETED";
      readonly counts: Readonly<Record<SeatIndex, number>>;
      readonly recycledDeck: boolean;
      readonly dealerSeat: SeatIndex;
    }
  | { readonly type: "PARES_DECLARED"; readonly seat: SeatIndex; readonly hasPares: boolean }
  | { readonly type: "JUEGO_DECLARED"; readonly seat: SeatIndex; readonly hasJuego: boolean }
  | { readonly type: "LANCE_PASO_SPOKEN"; readonly lance: LanceId; readonly seat: SeatIndex }
  | {
      readonly type: "LANCE_OMITTED";
      readonly lance: "PARES" | "JUEGO";
      readonly reason: "NONE_ELIGIBLE" | "SINGLE_TEAM_ELIGIBLE";
      readonly eligibleTeam: TeamId | null;
      readonly nextTarget: "JUEGO" | "PUNTO" | "HAND_SHOWDOWN";
    }
  | { readonly type: "BET_PLACED"; readonly lance: LanceId; readonly seat: SeatIndex; readonly offer: number | "ORDAGO" }
  | { readonly type: "BET_RESPONSE"; readonly lance: LanceId; readonly seat: SeatIndex; readonly response: "QUIERO" | "NO_QUIERO" }
  | {
      readonly type: "DEJADA_AWARDED";
      readonly lance: LanceId;
      readonly team: TeamId;
      readonly points: number;
      readonly wasOrdago?: boolean | undefined;
    }
  | { readonly type: "SIGNAL_EMITTED"; readonly fromSeat: SeatIndex; readonly signal: SignalCode }
  | { readonly type: "SIGNAL_INTERCEPTED"; readonly bySeat: SeatIndex; readonly fromSeat: SeatIndex; readonly signal: SignalCode }
  | { readonly type: "PHASE_CHANGED"; readonly from: MatchPhase; readonly to: MatchPhase }
  | { readonly type: "GAME_WON"; readonly team: TeamId; readonly gameNumber: number }
  | { readonly type: "MATCH_WON"; readonly team: TeamId };

export type EngineErrorCode =
  | "INVALID_PHASE"
  | "NOT_PLAYERS_TURN"
  | "ALREADY_DISCARDED"
  | "INVALID_DISCARD_COUNT"
  | "CARD_NOT_IN_HAND"
  | "DUPLICATE_DISCARD_CARD"
  | "INVALID_BET_AMOUNT"
  | "SIGNALS_DISABLED"
  | "SIGNALS_PROHIBITED_MUS_CORRIDO"
  | "UNTRUTHFUL_SIGNAL"
  | "NO_SIGNAL_TO_INTERCEPT"
  | "CANNOT_INTERCEPT_OWN_TEAM";

export type EngineResult =
  | {
      readonly ok: true;
      readonly state: MatchState;
      readonly events: readonly EngineDomainEvent[];
    }
  | {
      readonly ok: false;
      readonly errorCode: EngineErrorCode;
      readonly message: string;
    };
