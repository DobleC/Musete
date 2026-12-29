import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Wrench } from "lucide-react";
import type {
  CardId,
  GameAction,
  SeatIndex,
  TeamId,
} from "@musete/mus-engine";
import { sessionRuntime, useSessionStore } from "../store/index.js";
import {
  debugAddPointsToSeat,
  debugForceSeatAction,
  debugSetManoSeat,
  debugSetPlayerCard,
  debugSetTeamGamesAndVacas,
  type CardSlotIndex,
  type DebugMutationOutcome,
} from "./debug-state-mutations.js";
import { DebugToolsModal } from "./DebugToolsModal.js";

/**
 * Botón rojo de solo icono (compilado únicamente con VITE_MUSETE_DEBUG=true).
 * Solo se muestra durante una partida activa, anclado a la esquina inferior
 * izquierda del tapete.
 */
export function DebugToolsOverlay() {
  const playerView = useSessionStore((s) => s.playerView);
  const lobby = useSessionStore((s) => s.lobby);
  const [isOpen, setIsOpen] = useState(false);
  const [botsPaused, setBotsPaused] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feltAnchor, setFeltAnchor] = useState<HTMLElement | null>(null);

  const controller = sessionRuntime.getController();
  const isInActiveMatch =
    playerView !== null && playerView.phase !== "LOBBY" && controller !== null;

  useEffect(() => {
    if (!isInActiveMatch) {
      setFeltAnchor(null);
      if (isOpen) {
        setIsOpen(false);
        setFeedback(null);
      }
      setBotsPaused(false);
      return undefined;
    }

    const syncFelt = (): void => {
      const el = document.querySelector<HTMLElement>('[data-musete-felt="true"]');
      setFeltAnchor((prev) => (prev === el ? prev : el));
    };

    syncFelt();
    const observer = new MutationObserver(syncFelt);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [isInActiveMatch, isOpen]);

  useEffect(() => {
    if (!controller) return;
    setBotsPaused(controller.isDebugBotsPaused());
  }, [controller]);

  const handleToggleBotsPaused = (): void => {
    const activeController = sessionRuntime.getController();
    if (!activeController) return;
    const nextPaused = !activeController.isDebugBotsPaused();
    activeController.setDebugBotsPaused(nextPaused);
    setBotsPaused(nextPaused);
  };

  const runMutation = (
    fn: (
      state: ReturnType<NonNullable<typeof controller>["getAuthoritativeMatchState"]>
    ) => DebugMutationOutcome
  ): void => {
    const activeController = sessionRuntime.getController();
    if (!activeController) return;
    let errorMessage: string | null = null;
    activeController.applyDebugStateMutation((state) => {
      const outcome = fn(state);
      if (!outcome.ok) {
        errorMessage = outcome.message;
        return null;
      }
      return { state: outcome.state, events: outcome.events };
    });
    setFeedback(errorMessage);
  };

  const authoritativeState =
    isOpen && controller ? controller.getAuthoritativeMatchState() : null;

  if (!isInActiveMatch || !feltAnchor) {
    return null;
  }

  const triggerButton = (
    <button
      type="button"
      data-testid="debug-tools-trigger"
      onClick={() => {
        setFeedback(null);
        setIsOpen(true);
      }}
      title="Abrir Debug Tools"
      aria-label="Debug Tools"
      className="absolute bottom-2 left-2 z-30 inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-control)] border border-terracotta-400/70 bg-terracotta-600 text-ivory-100 shadow-[var(--shadow-card-lifted)] transition-[background-color,opacity,transform] duration-150 cursor-pointer hover:bg-terracotta-600/90 active:translate-y-px"
    >
      <Wrench className="h-4 w-4" aria-hidden="true" />
    </button>
  );

  return (
    <>
      {createPortal(triggerButton, feltAnchor)}

      {isOpen && authoritativeState && (
        <DebugToolsModal
          isOpen={isOpen}
          matchState={authoritativeState}
          lobby={lobby}
          botsPaused={botsPaused}
          feedback={feedback}
          onClose={() => {
            setIsOpen(false);
            setFeedback(null);
          }}
          onToggleBotsPaused={handleToggleBotsPaused}
          onReplaceCard={(seat: SeatIndex, slot: CardSlotIndex, cardId: CardId) =>
            runMutation((state) => debugSetPlayerCard(state, seat, slot, cardId))
          }
          onForceAction={(action: GameAction) =>
            runMutation((state) => debugForceSeatAction(state, action))
          }
          onSetManoSeat={(seat: SeatIndex) =>
            runMutation((state) => debugSetManoSeat(state, seat))
          }
          onAddPointsToSeat={(seat: SeatIndex, delta: number) =>
            runMutation((state) => debugAddPointsToSeat(state, seat, delta))
          }
          onSetTeamGamesAndVacas={(
            team: TeamId,
            gamesWon: number,
            vacasWon: number
          ) =>
            runMutation((state) =>
              debugSetTeamGamesAndVacas(state, team, gamesWon, vacasWon)
            )
          }
        />
      )}
    </>
  );
}
