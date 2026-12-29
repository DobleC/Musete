import type { MatchState, TeamId } from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { getSeatDisplayName } from "../components/table/table-helpers.js";
import {
  StatusPlate,
  TactileButton,
  WoodInsetWell,
} from "../components/ui/SurfacePrimitives.js";

export interface DebugMatchScoreTabProps {
  readonly matchState: MatchState;
  readonly lobby: LobbyState | null;
  readonly onSetTeamGamesAndVacas: (
    team: TeamId,
    gamesWon: number,
    vacasWon: number
  ) => void;
}

export function DebugMatchScoreTab({
  matchState,
  lobby,
  onSetTeamGamesAndVacas,
}: DebugMatchScoreTabProps) {
  const gamesToWinVaca = Math.ceil(matchState.config.gamesPerVaca / 2);
  const vacasWon = matchState.vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };

  const teams: readonly {
    readonly id: TeamId;
    readonly title: string;
    readonly members: string;
    readonly tone: "brass" | "copper";
  }[] = [
    {
      id: "TEAM_A",
      title: "Pareja A",
      members: `${getSeatDisplayName(lobby, 0)} y ${getSeatDisplayName(lobby, 2)}`,
      tone: "brass",
    },
    {
      id: "TEAM_B",
      title: "Pareja B",
      members: `${getSeatDisplayName(lobby, 1)} y ${getSeatDisplayName(lobby, 3)}`,
      tone: "copper",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="text-xs text-ivory-300 tabular-nums">
        Vaca al mejor de {matchState.config.gamesPerVaca} juegos (se necesitan{" "}
        <strong className="text-ivory-100">{gamesToWinVaca}</strong> juegos por vaca).
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {teams.map((team) => {
          const currentGames = matchState.gamesWon[team.id];
          const currentVacas = vacasWon[team.id];

          return (
            <WoodInsetWell key={team.id} className="space-y-3 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ivory-100">
                    {team.title}
                  </div>
                  <div className="truncate text-xs text-ivory-300">
                    {team.members}
                  </div>
                </div>
                <StatusPlate tone={team.tone}>
                  {matchState.scores[team.id]}/{matchState.config.targetScore} pts
                </StatusPlate>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-wood-700/70 bg-wood-900 px-3 py-2">
                <div>
                  <div className="text-xs font-bold text-ivory-100">
                    Juegos ganados
                  </div>
                  <div className="text-[11px] text-ivory-300 tabular-nums">
                    Máximo {gamesToWinVaca}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <TactileButton
                    variant="wood"
                    size="icon"
                    disabled={currentGames <= 0}
                    onClick={() =>
                      onSetTeamGamesAndVacas(team.id, currentGames - 1, currentVacas)
                    }
                    aria-label={`Restar juego a ${team.title}`}
                  >
                    -
                  </TactileButton>
                  <span className="min-w-[2rem] text-center text-base font-bold text-ivory-100 tabular-nums">
                    {currentGames}
                  </span>
                  <TactileButton
                    variant="brass"
                    size="icon"
                    disabled={currentGames >= gamesToWinVaca}
                    onClick={() =>
                      onSetTeamGamesAndVacas(team.id, currentGames + 1, currentVacas)
                    }
                    aria-label={`Sumar juego a ${team.title}`}
                  >
                    +
                  </TactileButton>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-wood-700/70 bg-wood-900 px-3 py-2">
                <div>
                  <div className="text-xs font-bold text-ivory-100">
                    Vacas ganadas
                  </div>
                  <div className="text-[11px] text-ivory-300">
                    Marcador acumulado
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <TactileButton
                    variant="wood"
                    size="icon"
                    disabled={currentVacas <= 0}
                    onClick={() =>
                      onSetTeamGamesAndVacas(team.id, currentGames, currentVacas - 1)
                    }
                    aria-label={`Restar vaca a ${team.title}`}
                  >
                    -
                  </TactileButton>
                  <span className="min-w-[2rem] text-center text-base font-bold text-brass-300 tabular-nums">
                    {currentVacas}
                  </span>
                  <TactileButton
                    variant="brass"
                    size="icon"
                    onClick={() =>
                      onSetTeamGamesAndVacas(team.id, currentGames, currentVacas + 1)
                    }
                    aria-label={`Sumar vaca a ${team.title}`}
                  >
                    +
                  </TactileButton>
                </div>
              </div>
            </WoodInsetWell>
          );
        })}
      </div>
    </div>
  );
}
