import type { GameAction } from "../types/actions.types.js";
import type { LanceId, SignalCode } from "../types/state.types.js";
import { getOpposingTeam, getPartnerSeat, getTeamOfSeat } from "../core/turn-order.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";
import type { BotTurnView } from "./bot-types.js";
import { computeExtremeLanceEquity } from "./extreme-equity-eval.js";
import { computeEndgameHorizon, computeGameEquityCallThreshold, computeOrdagoWinThreshold } from "./extreme-game-equity.js";
import { CALIBRATED_EXTREME_PARAMS, type ExtremeCpuParams } from "./extreme-params.js";
import { encodePlayerHand } from "./optimal-hand-model.js";

export { computeExtremeLanceEquity } from "./extreme-equity-eval.js";

function matchesMajorLanceSignal(sig: SignalCode | null | undefined, lance: LanceId): boolean {
  if (!sig) return false;
  return (
    (lance === "JUEGO" && sig === "TREINTA_Y_UNA") || (lance === "PARES" && sig === "DUPLES") ||
    (lance === "GRANDE" && sig === "TRES_REYES") || (lance === "CHICA" && sig === "TRES_ASES")
  );
}

export function chooseExtremeCpuBettingAction(
  view: BotTurnView,
  params: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS,
  unitFloat = 0.5
): GameAction {
  const betting = view.currentBetting;
  if (!betting) return { type: "CONTINUE_AFTER_SHOWDOWN" };

  const seat = view.seat;
  const lance = betting.lance;
  const myTeam = getTeamOfSeat(seat);
  const target = view.config.targetScore;
  const myScore = view.scores[myTeam];
  const oppScore = view.scores[getOpposingTeam(myTeam)];
  const myRem = target - myScore;
  const oppRem = target - oppScore;

  const myEnc = encodePlayerHand(view.myHand, view.config);
  const horizon = computeEndgameHorizon(view, lance);
  const partnerSeat = getPartnerSeat(seat);
  const partnerEligible = betting.eligibleSeats.includes(partnerSeat);
  const partnerStillToDefend = partnerEligible && betting.defendingResponses[partnerSeat] === undefined;

  if (betting.status === "AWAITING_ORDAGO_DEFENSE") {
    const dejadaLoss = Math.max(1, betting.previousCommittedBet);
    const { equity, avgRivalBluffRate, avgRivalAggrRate, avgRivalSampleWeight } =
      computeExtremeLanceEquity(view, lance, params, params.baseRivalBetSkew * 2.15, myEnc);

    if (horizon.myGuaranteedPriorExit && !horizon.dejadaLosesGameToRival && equity < 0.96) return { type: "LANCE_NO_QUIERO", seat };
    if ((horizon.dejadaLosesGameToRival || horizon.oppThreatensEarlyExit >= 0.85) && (!partnerStillToDefend || equity >= 0.68) && equity > 0.01) {
      return { type: "LANCE_QUIERO", seat };
    }

    const ordagoBreakEven = computeOrdagoWinThreshold(myScore, oppScore, target, dejadaLoss);
    const desperationDiscount = Math.max(0, 0.36 - ordagoBreakEven) * 0.72;
    const rivalDesperateShove = myRem <= 4 && oppRem >= 10 ? 0.10 : 0;
    const baseBlend = Math.max(ordagoBreakEven, params.ordagoCallWinProb - desperationDiscount - rivalDesperateShove);
    const profileAdj =
      avgRivalSampleWeight *
      (params.adaptTightRespectGain * Math.max(0, 0.24 - avgRivalAggrRate) * 0.35 -
        params.adaptBluffCatchGain * Math.max(0, avgRivalBluffRate - 0.16) * 0.60);
    const deferOrdago = partnerStillToDefend && !view.partnerSignal ? params.firstDefenderDeferMargin * 0.45 : 0;
    const ordThr = Math.min(0.97, Math.max(0.18, baseBlend + profileAdj + deferOrdago));

    return equity >= ordThr ? { type: "LANCE_QUIERO", seat } : { type: "LANCE_NO_QUIERO", seat };
  }

  if (betting.status === "AWAITING_DEFENSE") {
    const offer = typeof betting.currentOffer === "number" ? betting.currentOffer : 2;
    const prev = betting.previousCommittedBet;
    const totalBet = prev + offer;
    const dejadaLoss = prev === 0 ? 1 : prev;

    const attSeats = params.legacyV1 !== true ? view.tableMemory?.activeHandAttackers[lance] : undefined;
    const lastAtt = attSeats?.[attSeats.length - 1];
    const isLastSeatSteal =
      lastAtt !== undefined && offer <= 2 && prev === 0 && lance !== "JUEGO" &&
      betting.eligibleSeats.indexOf(lastAtt) === betting.eligibleSeats.length - 1;
    const betSkewScale = offer >= 4 || prev >= 2 ? 1.45 : lance === "JUEGO" ? 0.58 : isLastSeatSteal ? 0.68 : 1.0;
    const { equity, eligibleRivalCount, avgRivalFoldRate, avgRivalAggrRate, avgRivalBluffRate, avgRivalSampleWeight } =
      computeExtremeLanceEquity(view, lance, params, params.baseRivalBetSkew * betSkewScale, myEnc);

    if (horizon.myGuaranteedPriorExit && !horizon.dejadaLosesGameToRival && equity < 0.92) return { type: "LANCE_NO_QUIERO", seat };
    if (oppRem <= 3 && horizon.oppThreatensEarlyExit >= 0.84 && equity >= Math.max(0.40, 0.56 - params.endgameDesperationBoost)) {
      return { type: "LANCE_ORDAGO", seat };
    }
    if (horizon.dejadaLosesGameToRival && (!partnerStillToDefend || equity >= 0.52) && !(lance === "PUNTO" && partnerStillToDefend && equity < 0.56)) {
      return equity >= 0.76 && myRem > totalBet ? { type: "LANCE_ORDAGO", seat } : { type: "LANCE_QUIERO", seat };
    }

    const is4R = view.config.deckMode === "4_REYES";
    const myExtraBonus =
      lance === "GRANDE" || lance === "CHICA" ? 0
      : lance === "PUNTO" ? 1
      : lance === "PARES" ? evaluatePares(view.myHand, view.config.deckMode).intrinsicPoints + (partnerEligible ? 1 : 0)
      : evaluateHandPoints(view.myHand, view.config).intrinsicJuegoPoints + (partnerEligible ? 2 : 0);
    const oppExtraBonus =
      lance === "GRANDE" || lance === "CHICA" ? 0
      : lance === "PUNTO" ? 1
      : lance === "PARES" ? Math.round(eligibleRivalCount * (is4R ? 1.4 : 1.8))
      : Math.round(eligibleRivalCount * 2.3);

    const geBreakEven = computeGameEquityCallThreshold({
      myScore, oppScore, targetScore: target, dejadaLoss, totalBet, myExtraBonus, oppExtraBonus,
    });
    const tightPenalty =
      avgRivalSampleWeight *
      (params.adaptTightRespectGain * Math.max(0, 0.24 - avgRivalAggrRate) * 0.55 -
        params.adaptBluffCatchGain * Math.max(0, avgRivalBluffRate - 0.16) * 0.70);
    const deferMargin = partnerStillToDefend && !view.partnerSignal ? params.firstDefenderDeferMargin : 0;
    const puntoFloor = lance === "PUNTO" && partnerStillToDefend && !view.partnerSignal ? 0.56 : 0;
    const minCall = Math.max(puntoFloor, Math.min(0.95, Math.max(0.05, geBreakEven + params.callMarginBase + tightPenalty + deferMargin)));

    if (equity >= minCall) {
      if (
        equity >= params.ordagoAttackWinProb &&
        (oppRem <= 4 || prev >= 6) &&
        !(myScore - oppScore >= 15 && oppRem > 10)
      ) return { type: "LANCE_ORDAGO", seat };
      if (equity >= params.reenvidoEdge && prev < 10) {
        const amount = myRem <= 6 ? Math.max(2, Math.floor(myRem)) : equity >= 0.89 && (avgRivalFoldRate < 0.64 || unitFloat > 0.48) ? 4 : 2;
        return { type: "LANCE_REENVIDO", seat, amount };
      }
      return { type: "LANCE_QUIERO", seat };
    }
    return { type: "LANCE_NO_QUIERO", seat };
  }

  if (betting.status === "NO_BET") {
    const { equity, soloEquity, allRivalsChecked, avgRivalFoldRate, avgRivalSampleWeight } =
      computeExtremeLanceEquity(view, lance, params, 0, myEnc);

    if (horizon.myGuaranteedPriorExit && equity < 0.93) return { type: "LANCE_PASO", seat };
    if (oppRem <= 3 && horizon.oppThreatensEarlyExit >= 0.84 && equity >= Math.max(0.42, 0.58 - params.endgameDesperationBoost)) {
      return { type: "LANCE_ORDAGO", seat };
    }

    const partnerAfterMe = betting.eligibleSeats.indexOf(partnerSeat) > betting.eligibleSeats.indexOf(seat);
    const partnerHasMonsterSig = matchesMajorLanceSignal(view.partnerSignal, lance);
    const activeLeadEquity = partnerAfterMe && partnerHasMonsterSig ? soloEquity : equity;

    if (oppRem <= 3 && (lance === "GRANDE" || lance === "CHICA") && activeLeadEquity >= 0.76) {
      if (myRem <= 6) return { type: "LANCE_ENVIDO", seat, amount: Math.max(2, Math.floor(myRem)) };
      return oppRem <= 2 || unitFloat > 0.45 ? { type: "LANCE_ORDAGO", seat } : { type: "LANCE_ENVIDO", seat, amount: 5 };
    }

    const baseOpen = view.config.deckMode === "4_REYES" ? params.openValueEdge4R : params.openValueEdge8R;
    const openBetEdge =
      lance === "PUNTO" ? (allRivalsChecked ? Math.max(0.58, params.postCheckStealEdge) : Math.max(0.69, baseOpen))
      : allRivalsChecked ? params.postCheckStealEdge : baseOpen;

    if (activeLeadEquity >= openBetEdge) {
      if (activeLeadEquity >= 0.96 && unitFloat < 0.14 && !(myScore - oppScore >= 15 && oppRem > 10)) {
        return { type: "LANCE_ORDAGO", seat };
      }
      const amount =
        myRem <= 5 && activeLeadEquity >= 0.74 ? Math.max(2, Math.floor(myRem))
        : avgRivalFoldRate < 0.62 && activeLeadEquity >= 0.80 ? (activeLeadEquity >= 0.90 ? 5 : 4)
        : activeLeadEquity >= 0.90 && unitFloat > 0.48 ? 4
        : activeLeadEquity >= 0.95 && unitFloat > 0.78 ? 6 : 2;
      return { type: "LANCE_ENVIDO", seat, amount };
    }

    const ownIntercepted = view.tableMemory?.ownSignalInterceptedInRound === true;
    if (partnerAfterMe && !ownIntercepted && soloEquity < 0.45 && partnerHasMonsterSig && unitFloat < params.partnerBaitBetFreq * 0.5) {
      return { type: "LANCE_ENVIDO", seat, amount: 2 };
    }

    if (allRivalsChecked && !partnerAfterMe && oppRem > 3 && !ownIntercepted && !matchesMajorLanceSignal(view.interceptedRivalSignal, lance)) {
      const effectiveBluffFreq = params.bluffRateBase * Math.max(0.05, 1 + params.adaptFoldExploitGain * avgRivalSampleWeight * (avgRivalFoldRate - 0.74) * 4.5);
      const minBluffFloor = avgRivalFoldRate > 0.80 ? 0.14 : lance === "PUNTO" ? 0.35 : 0.24;
      if (soloEquity >= minBluffFloor && unitFloat < effectiveBluffFreq) return { type: "LANCE_ENVIDO", seat, amount: 2 };
    }
    return { type: "LANCE_PASO", seat };
  }

  return { type: "CONTINUE_AFTER_SHOWDOWN" };
}
