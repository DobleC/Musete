import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type {
  CompletedLanceRecord,
  LanceBettingState,
  LanceId,
  MatchPhase,
  SeatIndex,
  SeatMap,
  SignalCode,
  TeamMap,
} from "../types/state.types.js";
import type { PublicTableMemory } from "./public-table-memory.js";

export const BOT_PROFILES = ["PRUDENTE", "ESTANDAR", "FAROLERO", "OPTIMA", "EXTREMA"] as const;
export type BotProfile = (typeof BOT_PROFILES)[number];

/**
 * Strictly legal, single-seat visible view passed to CPU decision engines.
 * Never includes `rngSeed`, `drawPile`, `previousDiscards` card identities,
 * rival hands, or un-intercepted rival signals.
 */
export interface BotTurnView {
  readonly config: RoomRulesConfig;
  readonly phase: MatchPhase;
  readonly scores: TeamMap<number>;
  readonly seat: SeatIndex;
  readonly myHand: PlayerHand;
  readonly currentBetting: LanceBettingState | null;
  readonly decisionSeed: number;
  readonly manoSeat?: SeatIndex;
  readonly musCorridoActive?: boolean;
  readonly musResponses?: SeatMap<"MUS" | "CORTAR_MUS" | null>;
  readonly discardRoundCount?: number;
  readonly pereteForcedMus?: boolean;
  readonly previousDiscardsCount?: number;
  readonly paresDeclarations?: SeatMap<boolean> | null;
  readonly juegoDeclarations?: SeatMap<boolean> | null;
  readonly completedLances?: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly partnerSignal?: SignalCode | null | undefined;
  readonly interceptedRivalSignal?: SignalCode | null | undefined;
  readonly interceptedRivalSeat?: SeatIndex | null | undefined;
  readonly tableMemory?: PublicTableMemory | null | undefined;
}

/**
 * Empirically tunable hyperparameters for the game-theoretic "OPTIMA" CPU.
 */
export interface OptimalCpuParams {
  readonly cutThresholdMano: number;
  readonly cutThresholdPostre: number;
  readonly cutThresholdCorrido: number;
  readonly corridoLateRoundDiscount: number;
  readonly drawUpgradeWeight: number;
  readonly rivalBetSkew: number;
  readonly rivalPassCap: number;
  readonly discardRoundSkew: number;
  readonly valueBetEdge: number;
  readonly postCheckBetEdge: number;
  readonly semiBluffFreq: number;
  readonly reenvidoEquityThreshold: number;
  readonly callSafetyMargin: number;
  readonly firstDefenderPassMargin: number;
  readonly ordagoCallEquity: number;
  readonly ordagoAttackEquity: number;
}

/**
 * Frozen optimal parameter vector calibrated across thousands of mirror vacas
 * in 8_REYES and 4_REYES (40 and 30 target scores) against all baseline profiles.
 */
export const CALIBRATED_OPTIMAL_PARAMS: OptimalCpuParams = {
  cutThresholdMano: 2.35,
  cutThresholdPostre: 2.85,
  cutThresholdCorrido: 2.45,
  corridoLateRoundDiscount: 0.28,
  drawUpgradeWeight: 0.42,
  rivalBetSkew: 2.40,
  rivalPassCap: 0.58,
  discardRoundSkew: 0.32,
  valueBetEdge: 0.62,
  postCheckBetEdge: 0.48,
  semiBluffFreq: 0.10,
  reenvidoEquityThreshold: 0.83,
  callSafetyMargin: 0.06,
  firstDefenderPassMargin: 0.15,
  ordagoCallEquity: 0.79,
  ordagoAttackEquity: 0.89,
};
