import { SEATS, type SeatIndex, type TeamId } from "../types/state.types.js";

export function getTeamOfSeat(seat: SeatIndex): TeamId {
  return seat === 0 || seat === 2 ? "TEAM_A" : "TEAM_B";
}

export function getTeamSeats(team: TeamId): readonly [SeatIndex, SeatIndex] {
  return team === "TEAM_A" ? [0, 2] : [1, 3];
}

export function getOpposingTeam(team: TeamId): TeamId {
  return team === "TEAM_A" ? "TEAM_B" : "TEAM_A";
}

export function getPartnerSeat(seat: SeatIndex): SeatIndex {
  return SEATS[(seat + 2) % 4] ?? 0;
}

export function nextSeat(seat: SeatIndex): SeatIndex {
  return SEATS[(seat + 1) % 4] ?? 0;
}

/**
 * Seat immediately to the physical left looking toward the table center
 * (clockwise around the mat, opposite to `nextSeat` counter-clockwise turn order).
 */
export function prevSeat(seat: SeatIndex): SeatIndex {
  return SEATS[(seat + 3) % 4] ?? 0;
}

/**
 * Dealer (Postre): sits to the physical left of `firstSpeaker` (Mano) and deals to their right.
 */
export function getDealerSeat(firstSpeaker: SeatIndex): SeatIndex {
  return prevSeat(firstSpeaker);
}

/**
 * Cutter: sits to the physical left of `dealerSeat` and cuts the deck before dealing.
 */
export function getCutterSeat(dealerSeat: SeatIndex): SeatIndex {
  return prevSeat(dealerSeat);
}

/**
 * Returns the 4 seats ordered from Mano (index 0) to Postre (index 3).
 */
export function getSpeakingOrder(
  manoSeat: SeatIndex
): readonly [SeatIndex, SeatIndex, SeatIndex, SeatIndex] {
  const s1 = nextSeat(manoSeat);
  const s2 = nextSeat(s1);
  const s3 = nextSeat(s2);
  return [manoSeat, s1, s2, s3];
}

/**
 * Returns the 4 seats in speaking order for the `SPEAK_MUS` phase:
 * - When `musCorridoActive === true` (first hand of the vaca before cutting):
 *   individual circular order `[manoSeat, (manoSeat+1)%4, (manoSeat+2)%4, (manoSeat+3)%4]`.
 * - When `musCorridoActive === false` (Mano already fixed):
 *   pair-by-pair order `[manoSeat, getPartnerSeat(manoSeat), nextSeat(manoSeat), prevSeat(manoSeat)]`
 *   (Mano's pair first, then Postre's pair ending at Postre).
 */
export function getMusSpeakingOrder(
  manoSeat: SeatIndex,
  musCorridoActive: boolean
): readonly [SeatIndex, SeatIndex, SeatIndex, SeatIndex] {
  if (musCorridoActive) {
    return getSpeakingOrder(manoSeat);
  }
  return [
    manoSeat,
    getPartnerSeat(manoSeat),
    nextSeat(manoSeat),
    prevSeat(manoSeat),
  ];
}

/**
 * Returns the seats currently eligible to speak in `SPEAK_MUS`:
 * - In `musCorridoActive === true`: only the next individual seat in circular order.
 * - In `musCorridoActive === false`: both members of Mano's pair `[M, M+2]` (whichever haven't spoken yet)
 *   can speak in any order or simultaneously; once both say `"MUS"`, both members of Postre's pair
 *   `[M+1, M+3]` (whichever haven't spoken yet) can speak in any order or simultaneously.
 */
export function getEligibleMusSpeakers(
  manoSeat: SeatIndex,
  musCorridoActive: boolean,
  musResponses: Readonly<Record<SeatIndex, "MUS" | "CORTAR_MUS" | null>>,
  peretePrioritySeats?: readonly SeatIndex[]
): readonly SeatIndex[] {
  if (peretePrioritySeats && peretePrioritySeats.length > 0) {
    const nextPerete = peretePrioritySeats.find((s) => musResponses[s] === null);
    if (nextPerete !== undefined) {
      return [nextPerete];
    }
  }
  if (musCorridoActive) {
    const next = getSpeakingOrder(manoSeat).find((s) => musResponses[s] === null);
    return next !== undefined ? [next] : [];
  }
  const manoPair: readonly [SeatIndex, SeatIndex] = [
    manoSeat,
    getPartnerSeat(manoSeat),
  ];
  const pendingManoPair = manoPair.filter((s) => musResponses[s] === null);
  if (pendingManoPair.length > 0) {
    return pendingManoPair;
  }
  const postrePair: readonly [SeatIndex, SeatIndex] = [
    nextSeat(manoSeat),
    prevSeat(manoSeat),
  ];
  return postrePair.filter((s) => musResponses[s] === null);
}

/**
 * Distance from Mano in [0, 3], where 0 is Mano and 3 is Postre.
 */
export function getSeatPrecedenceIndex(
  seat: SeatIndex,
  manoSeat: SeatIndex
): number {
  return (seat - manoSeat + 4) % 4;
}

/**
 * Returns < 0 if `seatA` speaks before (beats on tie) `seatB`.
 */
export function compareSeatPrecedence(
  seatA: SeatIndex,
  seatB: SeatIndex,
  manoSeat: SeatIndex
): number {
  return (
    getSeatPrecedenceIndex(seatA, manoSeat) -
    getSeatPrecedenceIndex(seatB, manoSeat)
  );
}

/**
 * Filters and sorts an arbitrary list of seats according to Mano -> Postre order.
 */
export function orderSeatsByMano(
  seats: readonly SeatIndex[],
  manoSeat: SeatIndex
): SeatIndex[] {
  const unique = Array.from(new Set(seats));
  return unique.sort((a, b) => compareSeatPrecedence(a, b, manoSeat));
}
