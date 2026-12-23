import { createDeterministicRng } from "./domain-randomizer.mjs";

const ELO_LOGISTIC_SCALE = 400 / Math.LN10;
const Z_95 = 1.959964;

function normalTwoSidedPValue(absZ) {
  if (!Number.isFinite(absZ) || absZ <= 0) return 1;
  const x = absZ / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return Math.min(1, Math.max(0, poly * Math.exp(-x * x)));
}

/** Exact Wilson score confidence interval (95% default), safe for total === 0 or p in {0, 1}. */
export function wilsonConfidenceInterval(wins, total, z = Z_95) {
  if (!Number.isFinite(total) || total <= 0) return { rate: 0, low: 0, high: 0, halfWidth: 0 };
  const safeWins = Math.min(total, Math.max(0, wins));
  const [rate, z2] = [safeWins / total, z * z];
  const denom = 1 + z2 / total;
  const center = (rate + z2 / (2 * total)) / denom;
  const margin = (z * Math.sqrt(Math.max(0, (rate * (1 - rate)) / total + z2 / (4 * total * total)))) / denom;
  const low = safeWins <= 0 ? 0 : Math.max(0, center - margin);
  const high = safeWins >= total ? 1 : Math.min(1, center + margin);
  return { rate, low, high, halfWidth: 0.5 * (high - low) };
}

/** Continuity-corrected paired McNemar / sign test over discordant mirrored vaca pairs. */
export function pairedMirrorTest(bothWon, split, bothLost) {
  const [nWon, nSplit, nLost] = [Math.max(0, bothWon), Math.max(0, split), Math.max(0, bothLost)];
  const [totalPairs, discordantPairs] = [nWon + nSplit + nLost, nWon + nLost];
  const winRate = totalPairs > 0 ? (2 * nWon + nSplit) / (2 * totalPairs) : 0;
  if (discordantPairs <= 0) return { zScore: 0, pValue: 1, discordantPairs: 0, totalPairs, winRate };
  const diff = nWon - nLost;
  const absZ = Math.max(0, Math.abs(diff) - 1) / Math.sqrt(discordantPairs);
  return { zScore: (diff >= 0 ? 1 : -1) * absZ, pValue: normalTwoSidedPValue(absZ), discordantPairs, totalPairs, winRate };
}

function extractStratumMetrics(entry, index) {
  const stratumKey = entry.stratumKey ?? entry.key ?? `stratum-${index + 1}`;
  const [tot, w] = [entry.total ?? entry.totalVacas ?? 0, entry.wins ?? entry.vacaWins ?? 0];
  const winRate = typeof entry.winRate === "number" ? entry.winRate : tot > 0 ? w / tot : 0;
  let gameDiffNorm = 0;
  if (typeof entry.normalizedGameDiff === "number") gameDiffNorm = Math.max(-1, Math.min(1, entry.normalizedGameDiff));
  else if (typeof entry.gamesWon === "number" && typeof entry.gamesLost === "number") {
    const gTot = entry.gamesWon + entry.gamesLost;
    gameDiffNorm = gTot > 0 ? (entry.gamesWon - entry.gamesLost) / gTot : 0;
  } else if (typeof entry.meanGameDiff === "number") gameDiffNorm = Math.max(-1, Math.min(1, entry.meanGameDiff));
  return { stratumKey, winRate, gameDiffNorm };
}

/** Minimax-CVaR objective: J = 0.60*mean(W) + 0.25*CVaR_0.25(W) + 0.15*min(W) + 0.02*meanGameDiff. */
export function computeCompositeMinimaxFitness(stratumResults) {
  if (!Array.isArray(stratumResults) || stratumResults.length === 0) {
    return { fitness: 0, meanWinRate: 0, cvar25WinRate: 0, minStratumWinRate: 0, worstStratumKey: "NONE", meanGameDiff: 0 };
  }
  const parsed = stratumResults.map(extractStratumMetrics);
  const count = parsed.length;
  const meanWinRate = parsed.reduce((acc, s) => acc + s.winRate, 0) / count;
  const meanGameDiff = parsed.reduce((acc, s) => acc + s.gameDiffNorm, 0) / count;
  const sorted = [...parsed].sort((a, b) => a.winRate - b.winRate);
  const [worst, tailMass] = [sorted[0], 0.25 * count];
  let cvar25WinRate = worst.winRate;
  if (tailMass > 1) {
    const fullCount = Math.floor(tailMass);
    let tailSum = 0;
    for (let i = 0; i < fullCount; i++) tailSum += sorted[i].winRate;
    if (tailMass > fullCount && fullCount < count) tailSum += (tailMass - fullCount) * sorted[fullCount].winRate;
    cvar25WinRate = tailSum / tailMass;
  }
  const fitness = 0.6 * meanWinRate + 0.25 * cvar25WinRate + 0.15 * worst.winRate + 0.02 * meanGameDiff;
  return { fitness, meanWinRate, cvar25WinRate, minStratumWinRate: worst.winRate, worstStratumKey: worst.stratumKey, meanGameDiff };
}

function solveLinearSystem(matrix, rhs) {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    if (pivot !== col) [a[col], a[pivot]] = [a[pivot], a[col]];
    const diag = Math.abs(a[col][col]) < 1e-12 ? 1e-12 : a[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / diag;
      for (let k = col; k <= n; k++) a[row][k] -= factor * a[col][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = a[i][n];
    for (let j = i + 1; j < n; j++) sum -= a[i][j] * x[j];
    x[i] = sum / (Math.abs(a[i][i]) < 1e-12 ? 1e-12 : a[i][i]);
  }
  return x;
}

function normalizeMatchRecord(rec) {
  if (!Array.isArray(rec?.teamA) || !Array.isArray(rec?.teamB) || rec.teamA.length < 2 || rec.teamB.length < 2) return null;
  if (typeof rec.winsA === "number" && typeof rec.total === "number") return { teamA: rec.teamA, teamB: rec.teamB, winsA: rec.winsA, total: rec.total };
  if (typeof rec.winsA === "number" && typeof rec.winsB === "number") return { teamA: rec.teamA, teamB: rec.teamB, winsA: rec.winsA, total: rec.winsA + rec.winsB };
  if (typeof rec.scoreA === "number") return { teamA: rec.teamA, teamB: rec.teamB, winsA: rec.scoreA, total: 1 };
  if (rec.winnerTeam === "TEAM_A" || rec.winnerTeam === "TEAM_B") return { teamA: rec.teamA, teamB: rec.teamB, winsA: rec.winnerTeam === "TEAM_A" ? 1 : 0, total: 1 };
  return null;
}

/** Regularized Newton-Raphson Team Bradley-Terry Elo solver over pure & mixed 2v2 matches. */
export function fitTeamBradleyTerryElo(matchRecords, profileList, anchorProfile = "ESTANDAR", anchorElo = 1500) {
  const profiles = Array.isArray(profileList) && profileList.length > 0 ? [...profileList] : [];
  if (profiles.length === 0) {
    const seen = new Set();
    for (const r of matchRecords ?? []) for (const p of [...(r.teamA ?? []), ...(r.teamB ?? [])]) seen.add(p);
    profiles.push(...seen);
  }
  const P = profiles.length;
  const idxMap = new Map(profiles.map((p, i) => [p, i]));
  const anchorIdx = idxMap.get(anchorProfile) ?? 0;
  const freeIndices = profiles.map((_, i) => i).filter((i) => i !== anchorIdx);
  const [m, perProfile, buckets] = [freeIndices.length, profiles.map(() => ({ wins: 0, total: 0 })), new Map()];
  let totalMatches = 0;

  for (const raw of matchRecords ?? []) {
    const rec = normalizeMatchRecord(raw);
    if (!rec || rec.total <= 0) continue;
    const seats = [idxMap.get(rec.teamA[0]), idxMap.get(rec.teamA[1]), idxMap.get(rec.teamB[0]), idxMap.get(rec.teamB[1])];
    if (seats.some((s) => s === undefined)) continue;
    totalMatches += rec.total;
    for (const idx of [seats[0], seats[1]]) { perProfile[idx].wins += 0.5 * rec.winsA; perProfile[idx].total += 0.5 * rec.total; }
    for (const idx of [seats[2], seats[3]]) { perProfile[idx].wins += 0.5 * (rec.total - rec.winsA); perProfile[idx].total += 0.5 * rec.total; }
    const key = `${seats[0]},${seats[1]}|${seats[2]},${seats[3]}`;
    let b = buckets.get(key);
    if (!b) {
      const xFull = new Float64Array(P);
      xFull[seats[0]] += 0.5; xFull[seats[1]] += 0.5; xFull[seats[2]] -= 0.5; xFull[seats[3]] -= 0.5;
      b = { xFree: freeIndices.map((fi) => xFull[fi]), winsA: 0, total: 0 };
      buckets.set(key, b);
    }
    b.winsA += rec.winsA;
    b.total += rec.total;
  }

  const [theta, prior] = [new Float64Array(m), 0.002];
  let [iterations, converged] = [0, m === 0 || buckets.size === 0];
  let hess = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (__, j) => (i === j ? 1 : 0)));

  if (!converged) {
    const bucketList = [...buckets.values()];
    for (let iter = 0; iter < 400; iter++) {
      iterations = iter + 1;
      const grad = Array.from({ length: m }, (_, i) => -prior * theta[i]);
      hess = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (__, j) => (i === j ? prior : 0)));
      for (const b of bucketList) {
        let z = 0;
        for (let i = 0; i < m; i++) z += b.xFree[i] * theta[i];
        const pA = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
        const [res, w] = [b.winsA - b.total * pA, b.total * pA * (1 - pA)];
        for (let i = 0; i < m; i++) {
          if (b.xFree[i] === 0) continue;
          grad[i] += b.xFree[i] * res;
          for (let j = i; j < m; j++) hess[i][j] += w * b.xFree[i] * b.xFree[j];
        }
      }
      for (let i = 0; i < m; i++) for (let j = 0; j < i; j++) hess[i][j] = hess[j][i];
      const step = solveLinearSystem(hess, grad);
      let maxStep = 0;
      for (let i = 0; i < m; i++) {
        const s = Math.max(-1.25, Math.min(1.25, step[i]));
        theta[i] += s; maxStep = Math.max(maxStep, Math.abs(s));
      }
      if (iter >= 15 && maxStep < 1e-11) { converged = true; break; }
    }
  }
  const seFree = freeIndices.map((_, k) =>
    buckets.size === 0 ? 0 : ELO_LOGISTIC_SCALE * Math.sqrt(Math.max(0, solveLinearSystem(hess, Array.from({ length: m }, (__, j) => (j === k ? 1 : 0)))[k]))
  );
  const [ratings, eloByProfile, seByProfile] = [{}, {}, {}];
  for (let pIdx = 0; pIdx < P; pIdx++) {
    const [profile, freePos, st] = [profiles[pIdx], freeIndices.indexOf(pIdx), perProfile[pIdx]];
    const deltaVsAnchor = freePos >= 0 ? ELO_LOGISTIC_SCALE * theta[freePos] : 0;
    const [elo, se] = [anchorElo + deltaVsAnchor, freePos >= 0 ? seFree[freePos] : 0];
    ratings[profile] = { profile, elo, se, ci95Low: elo - Z_95 * se, ci95High: elo + Z_95 * se, deltaVsAnchor, matchesPlayed: st.total, vacaWinRate: st.total > 0 ? st.wins / st.total : 0 };
    eloByProfile[profile] = elo; seByProfile[profile] = se;
  }
  const ranking = Object.values(ratings).sort((a, b) => b.elo - a.elo);
  return { ratings, ranking, eloByProfile, seByProfile, anchorProfile: profiles[anchorIdx] ?? anchorProfile, anchorElo, iterations, converged, totalMatches };
}

function makeHorizonRow(id, label, unit, count, probAhead, probStrictlyAhead, tieRate, low, high) {
  return { id, label, unit, count, probAhead, probStrictlyAhead, tieRate, ci95Low: low, ci95High: high };
}

/** Resamples empirical hand/game/vaca margins across N in {1 mano, 1 juego, 1, 5, 15, 50, 100 vacas}. */
export function computeHorizonConvergenceCurve(mirrorOutcomes, rngSeed = 0x5eed1234) {
  let [handWins, handLosses, handTies, gameWins, gameLosses] = [0, 0, 0, 0, 0];
  const vacaSamples = [];

  for (const item of mirrorOutcomes ?? []) {
    if (Array.isArray(item.handPointDeltas)) {
      for (const d of item.handPointDeltas) {
        if (d > 0) handWins++; else if (d < 0) handLosses++; else handTies++;
      }
    } else if (typeof item.handWinsA === "number" && typeof item.handWinsB === "number") {
      handWins += item.handWinsA; handLosses += item.handWinsB; handTies += item.handTies ?? 0;
    }
    if (item.matchA && item.matchB) {
      gameWins += (item.matchA.gamesWonA ?? 0) + (item.matchB.gamesWonB ?? 0);
      gameLosses += (item.matchA.gamesWonB ?? 0) + (item.matchB.gamesWonA ?? 0);
      vacaSamples.push(
        { won: item.matchA.winnerTeam === "TEAM_A" ? 1 : 0, gameDiff: (item.matchA.gamesWonA ?? 0) - (item.matchA.gamesWonB ?? 0) },
        { won: item.matchB.winnerTeam === "TEAM_B" ? 1 : 0, gameDiff: (item.matchB.gamesWonB ?? 0) - (item.matchB.gamesWonA ?? 0) }
      );
    } else {
      const [gW, gL] = [item.gamesWonA ?? item.gamesWon ?? 0, item.gamesWonB ?? item.gamesLost ?? 0];
      gameWins += gW; gameLosses += gL;
      const wonFlag = typeof item.won === "boolean" ? item.won : typeof item.candidateWon === "boolean" ? item.candidateWon : item.winnerTeam === "TEAM_A";
      vacaSamples.push({ won: wonFlag ? 1 : 0, gameDiff: gW - gL });
    }
  }

  const [totalHands, totalGames, totalVacas] = [handWins + handLosses + handTies, gameWins + gameLosses, vacaSamples.length];
  const handCi = totalHands > 0 ? wilsonConfidenceInterval(handWins + 0.5 * handTies, totalHands) : { rate: 0.5, low: 0.5, high: 0.5 };
  const gameCi = totalGames > 0 ? wilsonConfidenceInterval(gameWins, totalGames) : { rate: 0.5, low: 0.5, high: 0.5 };
  const vaca1Ci = totalVacas > 0 ? wilsonConfidenceInterval(vacaSamples.reduce((s, v) => s + v.won, 0), totalVacas) : { rate: 0.5, low: 0.5, high: 0.5 };

  const curve = [
    makeHorizonRow("1_MANO", "1 mano", "mano", 1, handCi.rate, totalHands > 0 ? handWins / totalHands : 0.5, totalHands > 0 ? handTies / totalHands : 0, handCi.low, handCi.high),
    makeHorizonRow("1_JUEGO", "1 juego", "juego", 1, gameCi.rate, gameCi.rate, 0, gameCi.low, gameCi.high),
    makeHorizonRow("1_VACA", "1 vaca", "vaca", 1, vaca1Ci.rate, vaca1Ci.rate, 0, vaca1Ci.low, vaca1Ci.high),
  ];

  const [rng, resamples] = [createDeterministicRng(rngSeed), 4000];
  for (const nVacas of [5, 15, 50, 100]) {
    if (totalVacas === 0) { curve.push(makeHorizonRow(`${nVacas}_VACAS`, `${nVacas} vacas`, "vaca", nVacas, 0.5, 0.5, 0, 0.5, 0.5)); continue; }
    let [strictAhead, vacaTies, aheadScore] = [0, 0, 0];
    for (let r = 0; r < resamples; r++) {
      let [w, gDiff] = [0, 0];
      for (let k = 0; k < nVacas; k++) { const s = vacaSamples[rng.nextInt(totalVacas)]; w += s.won; gDiff += s.gameDiff; }
      if (2 * w > nVacas) { strictAhead++; aheadScore += 1; }
      else if (2 * w === nVacas) { vacaTies++; aheadScore += gDiff > 0 ? 1 : gDiff < 0 ? 0 : 0.5; }
    }
    const ci = wilsonConfidenceInterval(aheadScore, resamples);
    curve.push(makeHorizonRow(`${nVacas}_VACAS`, `${nVacas} vacas`, "vaca", nVacas, ci.rate, strictAhead / resamples, vacaTies / resamples, ci.low, ci.high));
  }
  return curve;
}
