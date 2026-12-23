export * from "./types/cards.types.js";
export * from "./types/config.types.js";
export * from "./types/state.types.js";
export * from "./types/actions.types.js";

export {
  createMusDeck,
  drawCardsWithRecycle,
  generateCryptoSeed,
  nextRandomStep,
  nextUint32Step,
  shuffleCards,
  toPlayerHand,
  unbiasedRandomIndex,
} from "./core/deck.js";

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
  CALIBRATED_OPTIMAL_PARAMS,
  type BotProfile,
  type BotTurnView,
  type OptimalCpuParams,
} from "./bots/bot-types.js";

export {
  chooseBotActionForMatchState,
  chooseBotActionForSeat,
  chooseBotActionFromView,
  chooseBotDiscardForSeat,
} from "./bots/bot-runner.js";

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
