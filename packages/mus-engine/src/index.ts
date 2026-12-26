export * from "./types/cards.types.js";
export * from "./types/config.types.js";
export * from "./types/state.types.js";
export * from "./types/actions.types.js";

export {
  createMusDeck,
  drawCardsWithRecycle,
  drawCardsWithRecycle256,
  generateCryptoSeed,
  nextRandomStep,
  nextUint32Step,
  shuffleCards,
  toPlayerHand,
  unbiasedRandomIndex,
} from "./core/deck.js";

export {
  expandSeedToState256,
  generateCryptoState256,
  nextChaCha8Block,
  resolveMatchRngState,
  shuffleCards256,
  type RngState256,
} from "./core/prng-256.js";

export { computePhysicalAmarracos } from "./core/amarracos-state.js";

export {
  compareSeatPrecedence,
  getCutterSeat,
  getDealerSeat,
  getEligibleMusSpeakers,
  getMusSpeakingOrder,
  getOpposingTeam,
  getPartnerSeat,
  getSeatPrecedenceIndex,
  getSpeakingOrder,
  getTeamOfSeat,
  getTeamSeats,
  nextSeat,
  orderSeatsByMano,
  prevSeat,
} from "./core/turn-order.js";

export {
  applyGameAction,
  createMatch,
  type CreateMatchOptions,
} from "./core/match-reducer.js";

export { getOpposingEligibleSeatsFromRight } from "./phases/betting-helpers.js";

export {
  LA_REBONITA_CARD_IDS,
  getCardGamePoints,
  getEffectiveRank,
  isLaRealHand,
  isLaRebonitaCards,
} from "./evaluators/card-ranks.js";

export {
  detectCastizoHandBadge,
  detectCastizoHandLabel,
  isMusNegroHand,
  isPereteCards,
  type CastizoHandBadge,
  type CastizoHandId,
} from "./evaluators/hand-names.js";

export {
  compareChicaHands,
  compareGrandeHands,
  findChicaWinner,
  findGrandeWinner,
  getChicaSortedRanks,
  getGrandeSortedRanks,
} from "./evaluators/grande-chica.js";

export {
  calculateTeamParesBonus,
  compareParesHands,
  evaluatePares,
  findParesWinner,
  type ParesCategory,
  type ParesEvaluation,
} from "./evaluators/pares.js";

export {
  JUEGO_HIERARCHY,
  calculateTeamJuegoBonus,
  compareJuegoHands,
  comparePuntoHands,
  evaluateHandPoints,
  findJuegoWinner,
  findPuntoWinner,
  type HandPointsEvaluation,
} from "./evaluators/juego-punto.js";

export {
  ALL_SIGNAL_CODES,
  getValidSignalsForHand,
  isSignalValidForHand,
} from "./evaluators/signals.js";

export {
  BOT_PROFILES,
  CALIBRATED_OPTIMAL_PARAMS,
  type BotProfile,
  type BotTurnView,
  type OptimalCpuParams,
} from "./bots/bot-types.js";

export {
  CALIBRATED_EXTREME_PARAMS,
  EXTREME_PARAM_SPECS,
  LEGACY_EXTREME_V1_PARAMS,
  extremeParamsToVector,
  paramsToVector,
  vectorToExtremeParams,
  vectorToParams,
  type ExtremeCpuParams,
  type ExtremeParamSpec,
} from "./bots/extreme-params.js";

export {
  createInitialTableMemory,
  getPosteriorSeatProfile,
  recordPublicMatchTransition,
  recordPublicTransition,
  type InterceptedRivalSignalRecord,
  type PosteriorSeatProfile,
  type PublicMemoryInputSnapshot,
  type PublicTableMemory,
  type SeatBehaviorStats,
} from "./bots/public-table-memory.js";

export {
  chooseBotSignalForSeat,
  chooseBotSignalForView,
  detectTruthfulHandSignal,
  getBotInterceptProbability,
  shouldAttemptSignalInterception,
  type SignalInterceptionCheckParams,
  type TruthfulHandSignal,
} from "./bots/bot-signals.js";

export {
  computeEndgameHorizon,
  computeGameEquityCallThreshold,
  computeOrdagoWinThreshold,
  getGameWinProbability,
  type EndgameSettlementHorizon,
  type GameEquityCallThresholdArgs,
} from "./bots/extreme-game-equity.js";

export {
  chooseBotActionForMatchState,
  chooseBotActionForSeat,
  chooseBotActionFromView,
  chooseBotDiscardForSeat,
  type BotExecutionOptions,
} from "./bots/bot-runner.js";

export {
  computeExtremeLanceEquity,
  matchesCanonicalSignal,
  type ExtremeLanceEquityResult,
} from "./bots/extreme-equity-eval.js";

export {
  selectExtremeCpuDiscards,
  shouldExtremeCpuCutMus,
} from "./bots/extreme-mus-discard.js";

export {
  chooseExtremeCpuBettingAction,
} from "./bots/extreme-betting.js";

export {
  evaluateBotLanceStrength,
  selectBotDiscards,
  shouldBotCutMus,
} from "./bots/bot-strategy.js";

export {
  evaluateHandCompositeEv,
  selectOptimalCpuDiscards,
  shouldOptimalCpuCutMus,
} from "./bots/optimal-mus-discard.js";

export {
  chooseOptimalCpuBettingAction,
  computeOptimalLanceEquity,
} from "./bots/optimal-betting.js";
