import { useState } from "react";
import { X } from "lucide-react";
import type {
  CardId,
  GameAction,
  MatchState,
  SeatIndex,
  TeamId,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import {
  TactileButton,
  WoodShellCard,
} from "../components/ui/SurfacePrimitives.js";
import type { CardSlotIndex } from "./debug-state-mutations.js";
import { DebugActionsTab } from "./DebugActionsTab.js";
import { DebugCardsTab } from "./DebugCardsTab.js";
import { DebugMatchScoreTab } from "./DebugMatchScoreTab.js";
import { DebugPointsTab } from "./DebugPointsTab.js";

type DebugTabId = "cards" | "actions" | "points" | "match";

const TABS: readonly { readonly id: DebugTabId; readonly label: string }[] = [
  { id: "cards", label: "Cartas" },
  { id: "actions", label: "Acciones" },
  { id: "points", label: "Puntos" },
  { id: "match", label: "Juegos y Vacas" },
];

export interface DebugToolsModalProps {
  readonly isOpen: boolean;
  readonly matchState: MatchState;
  readonly lobby: LobbyState | null;
  readonly botsPaused: boolean;
  readonly feedback: string | null;
  readonly onClose: () => void;
  readonly onToggleBotsPaused: () => void;
  readonly onReplaceCard: (
    seat: SeatIndex,
    slot: CardSlotIndex,
    cardId: CardId
  ) => void;
  readonly onForceAction: (action: GameAction) => void;
  readonly onSetManoSeat: (seat: SeatIndex) => void;
  readonly onAddPointsToSeat: (seat: SeatIndex, deltaPoints: number) => void;
  readonly onSetTeamGamesAndVacas: (
    team: TeamId,
    gamesWon: number,
    vacasWon: number
  ) => void;
}

export function DebugToolsModal({
  isOpen,
  matchState,
  lobby,
  botsPaused,
  feedback,
  onClose,
  onToggleBotsPaused,
  onReplaceCard,
  onForceAction,
  onSetManoSeat,
  onAddPointsToSeat,
  onSetTeamGamesAndVacas,
}: DebugToolsModalProps) {
  const [activeTab, setActiveTab] = useState<DebugTabId>("cards");

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Herramientas de depuración de partida"
      className="safe-modal-overlay fixed inset-0 z-[80] flex items-center justify-center bg-wood-950/85"
    >
      <WoodShellCard className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden border-terracotta-400/50">
        <header className="flex items-center justify-between gap-3 border-b border-wood-700/80 px-4 py-3">
          <h2 className="font-display text-lg font-bold text-ivory-100">
            Debug Tools
          </h2>
          <TactileButton
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Cerrar Debug Tools"
          >
            <X className="h-4 w-4" />
          </TactileButton>
        </header>

        <nav
          aria-label="Secciones debug"
          className="grid grid-cols-2 gap-1.5 border-b border-wood-700/70 bg-wood-950/45 px-4 py-2 sm:grid-cols-4"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] rounded-[var(--radius-control)] border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-terracotta-400 bg-terracotta-600 text-ivory-100"
                    : "border-wood-700 bg-wood-800 text-ivory-200 hover:border-brass-400/50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === "cards" && (
            <DebugCardsTab
              matchState={matchState}
              lobby={lobby}
              onReplaceCard={onReplaceCard}
            />
          )}
          {activeTab === "actions" && (
            <DebugActionsTab
              matchState={matchState}
              lobby={lobby}
              botsPaused={botsPaused}
              feedback={feedback}
              onToggleBotsPaused={onToggleBotsPaused}
              onForceAction={onForceAction}
              onSetManoSeat={onSetManoSeat}
            />
          )}
          {activeTab === "points" && (
            <DebugPointsTab
              matchState={matchState}
              lobby={lobby}
              onAddPointsToSeat={onAddPointsToSeat}
            />
          )}
          {activeTab === "match" && (
            <DebugMatchScoreTab
              matchState={matchState}
              lobby={lobby}
              onSetTeamGamesAndVacas={onSetTeamGamesAndVacas}
            />
          )}
        </div>
      </WoodShellCard>
    </div>
  );
}
