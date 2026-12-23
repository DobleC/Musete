import type { TargetScore } from "../types/config.types.js";
import type {
  PhysicalAmarracosState,
  PhysicalSeatAmarracos,
  PhysicalTeamAmarracos,
  SeatIndex,
  SeatStoneCustodyRole,
  TeamId,
  TeamMap,
} from "../types/state.types.js";

export type {
  PhysicalAmarracosState,
  PhysicalSeatAmarracos,
  PhysicalTeamAmarracos,
  SeatStoneCustodyRole,
};

function computeTeamAndSeatCustody(
  team: TeamId,
  rawScore: number,
  targetScore: TargetScore,
  fivePointSeat: SeatIndex,
  onePointSeat: SeatIndex
): {
  readonly teamState: PhysicalTeamAmarracos;
  readonly fiveSeatState: PhysicalSeatAmarracos;
  readonly oneSeatState: PhysicalSeatAmarracos;
} {
  const totalScore = Math.max(0, Math.min(targetScore, Math.floor(rawScore)));
  const remainingToWin = targetScore - totalScore;
  const paraSalirse = totalScore >= targetScore - 5 && totalScore < targetScore;
  const amarracosWithdrawn = paraSalirse;
  const amarracosCount = paraSalirse ? 0 : Math.floor(totalScore / 5);
  const piedrasCount = paraSalirse
    ? totalScore - (targetScore - 5)
    : totalScore % 5;

  return {
    teamState: {
      team,
      totalScore,
      targetScore,
      remainingToWin,
      paraSalirse,
      fivePointSeat,
      onePointSeat,
      amarracosCount,
      piedrasCount,
      amarracosWithdrawn,
    },
    fiveSeatState: {
      seat: fivePointSeat,
      team,
      role: "AMARRACOS_5",
      unitValue: 5,
      count: amarracosCount,
      paraSalirse,
      amarracosWithdrawn,
      remainingToWin,
    },
    oneSeatState: {
      seat: onePointSeat,
      team,
      role: "PIEDRAS_1",
      unitValue: 1,
      count: piedrasCount,
      paraSalirse,
      amarracosWithdrawn,
      remainingToWin,
    },
  };
}

/**
 * Computes physical amarracos custody per partnership and per table seat:
 * - Seats 0 & 1 hold 5-point amarracos (TEAM_A & TEAM_B respectively).
 * - Seats 2 & 3 hold 1-point stones (TEAM_A & TEAM_B respectively).
 * - When a team is within 5 points of closing the game ("Para salirse"),
 *   its 5-point amarracos are withdrawn and only unit stones remain on the table.
 */
export function computePhysicalAmarracos(
  scores: TeamMap<number>,
  targetScore: TargetScore
): PhysicalAmarracosState {
  const teamA = computeTeamAndSeatCustody("TEAM_A", scores.TEAM_A, targetScore, 0, 2);
  const teamB = computeTeamAndSeatCustody("TEAM_B", scores.TEAM_B, targetScore, 1, 3);

  return {
    teams: {
      TEAM_A: teamA.teamState,
      TEAM_B: teamB.teamState,
    },
    seats: {
      0: teamA.fiveSeatState,
      1: teamB.fiveSeatState,
      2: teamA.oneSeatState,
      3: teamB.oneSeatState,
    },
  };
}
