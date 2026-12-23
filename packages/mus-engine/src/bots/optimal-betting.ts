import type { GameAction } from "../types/actions.types.js";
import { getOpposingTeam, getPartnerSeat, getTeamOfSeat } from "../core/turn-order.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";
import { CALIBRATED_OPTIMAL_PARAMS, type BotTurnView, type OptimalCpuParams } from "./bot-types.js";
import { computeOptimalLanceEquity } from "./optimal-equity-eval.js";
import { encodePlayerHand, type EncodedLanceKeys } from "./optimal-hand-model.js";

export { computeOptimalLanceEquity } from "./optimal-equity-eval.js";

function computeGuaranteedPriorStones(
  view: BotTurnView,
  myEnc: EncodedLanceKeys
): { readonly myLocked: number; readonly oppLocked: number } {
  const myTeam = getTeamOfSeat(view.seat);
  const isMano = (view.manoSeat ?? view.seat) === view.seat;
  const is4R = view.config.deckMode === "4_REYES";
  let myLocked = 0;
  let oppLocked = 0;

  const g = view.completedLances?.GRANDE;
  if (
    g &&
    (g.resolution === "PASS" || g.resolution === "QUIERO") &&
    (myEnc.kings === 4 || (myEnc.kings === 3 && isMano && is4R))
  ) {
    myLocked += g.resolution === "PASS" ? 1 : g.committedBet;
  }
  const ch = view.completedLances?.CHICA;
  if (
    ch &&
    (ch.resolution === "PASS" || ch.resolution === "QUIERO") &&
    (myEnc.pitos === 4 || (myEnc.pitos === 3 && isMano && is4R))
  ) {
    myLocked += ch.resolution === "PASS" ? 1 : ch.committedBet;
  }
  if (view.completedLances?.PARES?.resolution === "UNCONTESTED" && view.paresDeclarations) {
    for (const s of [0, 1, 2, 3] as const) {
      if (!view.paresDeclarations[s]) continue;
      if (getTeamOfSeat(s) === myTeam) {
        myLocked += s === view.seat ? evaluatePares(view.myHand, view.config.deckMode).intrinsicPoints : 1;
      } else {
        oppLocked += 1;
      }
    }
  }
  return { myLocked, oppLocked };
}

export function chooseOptimalCpuBettingAction(
  view: BotTurnView,
  params: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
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
  const { myLocked, oppLocked } = computeGuaranteedPriorStones(view, myEnc);
  const oppClosesBeforeLance = oppRem - oppLocked <= 0;
  const myClosesBeforeLance = myRem - myLocked <= 0;

  if (betting.status === "AWAITING_ORDAGO_DEFENSE") {
    const dejadaLoss = Math.max(1, betting.previousCommittedBet);
    if (myClosesBeforeLance && oppScore + dejadaLoss < target) return { type: "LANCE_NO_QUIERO", seat };
    const { equity } = computeOptimalLanceEquity(view, lance, params, params.rivalBetSkew * 2.2, myEnc);
    if ((oppScore + dejadaLoss >= target || oppClosesBeforeLance) && equity > 0.01) {
      return { type: "LANCE_QUIERO", seat };
    }
    const ordThr =
      myScore - oppScore >= 14 && oppRem > 10
        ? Math.min(0.92, params.ordagoCallEquity + 0.09)
        : oppScore - myScore >= 15 && oppRem <= 8
          ? Math.max(0.58, params.ordagoCallEquity - 0.16)
          : params.ordagoCallEquity;
    return equity >= ordThr ? { type: "LANCE_QUIERO", seat } : { type: "LANCE_NO_QUIERO", seat };
  }

  if (betting.status === "AWAITING_DEFENSE") {
    const offer = typeof betting.currentOffer === "number" ? betting.currentOffer : 2;
    const prev = betting.previousCommittedBet;
    const totalBet = prev + offer;
    const dejadaLoss = prev === 0 ? 1 : prev;
    const { equity, eligibleRivalCount } = computeOptimalLanceEquity(
      view,
      lance,
      params,
      params.rivalBetSkew * (offer >= 4 || prev >= 2 ? 1.45 : 1.0),
      myEnc
    );

    const partnerSeat = getPartnerSeat(seat);
    const partnerEligible = betting.eligibleSeats.includes(partnerSeat);
    const partnerStillToDefend = partnerEligible && betting.defendingResponses[partnerSeat] === undefined;

    if (myClosesBeforeLance && oppScore + dejadaLoss < target && equity < 0.90) {
      return { type: "LANCE_NO_QUIERO", seat };
    }
    if (oppClosesBeforeLance && equity >= 0.36) return { type: "LANCE_ORDAGO", seat };
    if (
      oppScore + dejadaLoss >= target &&
      !(lance === "PUNTO" && partnerStillToDefend && !view.partnerSignal && equity < 0.56)
    ) {
      return equity >= 0.74 && myRem > totalBet ? { type: "LANCE_ORDAGO", seat } : { type: "LANCE_QUIERO", seat };
    }

    const bonusSwing =
      lance === "GRANDE" || lance === "CHICA"
        ? 0
        : lance === "PUNTO"
          ? 2
          : lance === "PARES"
            ? evaluatePares(view.myHand, view.config.deckMode).intrinsicPoints +
              (partnerEligible ? 1.4 : 0) +
              eligibleRivalCount * 1.6
            : evaluateHandPoints(view.myHand, view.config).intrinsicJuegoPoints +
              (partnerEligible ? 2.2 : 0) +
              eligibleRivalCount * 2.3;

    const potOddsBreakEven = (totalBet - dejadaLoss) / (2 * totalBet + bonusSwing);
    const lethalPenalty = oppScore + totalBet >= target && myScore + totalBet < target ? 0.11 : 0;
    const passMargin = partnerStillToDefend && !view.partnerSignal ? params.firstDefenderPassMargin : 0;
    const minCallEquity = Math.max(
      potOddsBreakEven + params.callSafetyMargin + lethalPenalty + passMargin,
      lance === "PUNTO" && partnerStillToDefend && !view.partnerSignal ? 0.56 : 0
    );

    if (equity >= minCallEquity) {
      if (
        equity >= params.ordagoAttackEquity &&
        (oppRem <= 4 || prev >= 6) &&
        !(myScore - oppScore >= 15 && oppRem > 10)
      ) {
        return { type: "LANCE_ORDAGO", seat };
      }
      if (equity >= params.reenvidoEquityThreshold && prev < 8) {
        const reenvidoAmount =
          myRem <= 6 ? Math.max(2, myRem) : equity >= 0.92 && unitFloat > 0.45 ? 4 : 2;
        return { type: "LANCE_REENVIDO", seat, amount: reenvidoAmount };
      }
      return { type: "LANCE_QUIERO", seat };
    }
    return { type: "LANCE_NO_QUIERO", seat };
  }

  if (betting.status === "NO_BET") {
    const { equity, allRivalsChecked } = computeOptimalLanceEquity(view, lance, params, 0, myEnc);
    if (myClosesBeforeLance && equity < 0.92) return { type: "LANCE_PASO", seat };
    if (oppClosesBeforeLance && equity >= 0.38) return { type: "LANCE_ORDAGO", seat };
    if (oppRem <= 3 && (lance === "GRANDE" || lance === "CHICA") && equity >= 0.78) {
      if (myRem <= 6) return { type: "LANCE_ENVIDO", seat, amount: Math.max(2, myRem) };
      return oppRem <= 2 || unitFloat > 0.45
        ? { type: "LANCE_ORDAGO", seat }
        : { type: "LANCE_ENVIDO", seat, amount: 5 };
    }
    const openBetEdge =
      lance === "PUNTO"
        ? allRivalsChecked
          ? Math.max(0.60, params.postCheckBetEdge)
          : Math.max(0.70, params.valueBetEdge)
        : allRivalsChecked
          ? params.postCheckBetEdge
          : params.valueBetEdge;
    if (equity >= openBetEdge) {
      if (equity >= 0.96 && unitFloat < 0.14 && !(myScore - oppScore >= 15 && oppRem > 10)) {
        return { type: "LANCE_ORDAGO", seat };
      }
      const amount =
        myRem <= 5 && equity >= 0.74
          ? Math.max(2, myRem)
          : equity >= 0.90 && unitFloat > 0.5
            ? 4
            : equity >= 0.95 && unitFloat > 0.8
              ? 6
              : 2;
      return { type: "LANCE_ENVIDO", seat, amount };
    }
    const partnerAfterMe =
      betting.eligibleSeats.indexOf(getPartnerSeat(seat)) > betting.eligibleSeats.indexOf(seat);
    if (
      allRivalsChecked &&
      !partnerAfterMe &&
      oppRem > 3 &&
      equity >= (lance === "PUNTO" ? 0.36 : 0.24) &&
      unitFloat < params.semiBluffFreq
    ) {
      return { type: "LANCE_ENVIDO", seat, amount: 2 };
    }
    return { type: "LANCE_PASO", seat };
  }

  return { type: "CONTINUE_AFTER_SHOWDOWN" };
}
