import { useEffect, useMemo, useState } from "react";
import type { CardId } from "@musete/mus-engine";
import { soundEffects } from "../audio/sound-effects.js";
import { countHumanSeats } from "../host/lobby-seat-queries.js";
import { useResponsiveTable } from "../hooks/useResponsiveTable.js";
import { preloadAllCardAssets } from "../presentation/card-asset-preloader.js";
import { useTablePresentation } from "../presentation/useTablePresentation.js";
import {
  resolveQrWebGuestParams,
  useSessionStore,
  useUiPreferencesStore,
} from "../store/index.js";
import { HotspotGuideModal } from "./HotspotGuideModal.js";
import { RulesManualModal } from "./rules/RulesManualModal.js";
import { DesktopTableLayout } from "./table/DesktopTableLayout.js";
import { HandShowdownModal } from "./table/HandShowdownModal.js";
import { PortraitTableLayout } from "./table/PortraitTableLayout.js";
import { TableQrInviteModal } from "./table/TableQrInviteModal.js";
import { TactileSignalsDrawer } from "./table/TactileSignalsDrawer.js";

/**
 * Orquestador ligero de mesa activa. Selecciona entre PortraitTableLayout
 * (4 zonas verticales ergonómicas a 100dvh) y DesktopTableLayout (cruz clásica
 * o modo apaisado compacto) mediante useResponsiveTable, sincronizando la
 * presentación física de mazo, voces y pausas explicativas.
 */
export function GameTableScreen() {
  const playerView = useSessionStore((s) => s.playerView);
  const lobby = useSessionStore((s) => s.lobby);
  const recentEvents = useSessionStore((s) => s.recentEvents);
  const hostServerInfo = useSessionStore((s) => s.hostServerInfo);
  const selectedQrUrl = useSessionStore((s) => s.selectedQrUrl);
  const selectQrUrl = useSessionStore((s) => s.selectQrUrl);
  const dispatchGameAction = useSessionStore((s) => s.dispatchGameAction);
  const leaveSession = useSessionStore((s) => s.leaveSession);
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const presentation = useTablePresentation(
    playerView,
    recentEvents,
    animationSpeed
  );
  const { mode } = useResponsiveTable();
  const [selectedDiscards, setSelectedDiscards] = useState<CardId[]>([]);
  const [muted, setMuted] = useState<boolean>(() => soundEffects.isMuted());
  const [showRulesManual, setShowRulesManual] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showHotspotGuide, setShowHotspotGuide] = useState(false);
  const [signalsSheetOpen, setSignalsSheetOpen] = useState(false);

  useEffect(() => {
    void preloadAllCardAssets();
  }, []);

  useEffect(() => {
    soundEffects.playForDomainEvents(recentEvents);
  }, [recentEvents]);

  useEffect(() => {
    if (playerView?.phase !== "DISCARD") {
      setSelectedDiscards([]);
    }
  }, [playerView?.phase, playerView?.hand?.handNumber]);

  useEffect(() => {
    if (playerView?.hand?.signalsProhibited && signalsSheetOpen) {
      setSignalsSheetOpen(false);
    }
  }, [playerView?.hand?.signalsProhibited, signalsSheetOpen]);

  if (!playerView || !playerView.hand) return null;

  const { hand } = playerView;
  const viewerSeat = playerView.viewerSeat;
  const hasMultipleHumans = countHumanSeats(lobby) >= 2;
  const canLeaveRoom = useMemo(() => resolveQrWebGuestParams() === null, []);
  const handleLeave = canLeaveRoom
    ? () => {
        void leaveSession();
      }
    : undefined;

  const canSelectDiscards =
    playerView.phase === "DISCARD" &&
    hand.myPendingDiscardIds === null &&
    !presentation.isChoreographyActive;

  const toggleDiscardCard = (cardId: CardId): void => {
    setSelectedDiscards((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const sharedLayoutProps = {
    playerView,
    hand,
    lobby,
    recentEvents,
    presentation,
    animationSpeed,
    selectedDiscards,
    canSelectDiscards,
    muted,
    signalsSheetOpen,
    onOpenSignals: () => setSignalsSheetOpen(true),
    onToggleMute: () => setMuted(soundEffects.toggleMuted()),
    onOpenRules: () => setShowRulesManual(true),
    onOpenQrInvite: hasMultipleHumans ? () => setShowQrModal(true) : undefined,
    onToggleDiscardCard: toggleDiscardCard,
    onClearDiscards: () => setSelectedDiscards([]),
    onDispatchAction: (action: Parameters<typeof dispatchGameAction>[0]) => {
      void dispatchGameAction(action);
    },
    onLeave: handleLeave,
  };

  return (
    <>
      {mode === "portrait-mobile" ? (
        <PortraitTableLayout {...sharedLayoutProps} />
      ) : (
        <DesktopTableLayout
          {...sharedLayoutProps}
          compactLandscape={mode === "landscape-compact"}
        />
      )}

      <TactileSignalsDrawer
        signalsMode={playerView.config.signalsMode}
        signalsProhibited={hand.signalsProhibited}
        isOpen={signalsSheetOpen}
        onClose={() => setSignalsSheetOpen(false)}
        viewerSeat={viewerSeat}
        myHand={hand.myHand}
        config={playerView.config}
        cardsRevealed={
          !presentation.viewerConcealedSlots.some(Boolean) &&
          !presentation.viewerFaceDownSlots.some(Boolean)
        }
        visibleSignal={playerView.visibleSignal}
        recentEvents={recentEvents}
        lobby={lobby}
        onEmitSignal={(signal) =>
          void dispatchGameAction({
            type: "EMIT_SIGNAL",
            seat: viewerSeat,
            signal,
          })
        }
        onInterceptSignal={() =>
          void dispatchGameAction({
            type: "INTERCEPT_SIGNAL",
            seat: viewerSeat,
          })
        }
      />

      {presentation.showdownGateOpen && hand.showdown && (
        <HandShowdownModal
          phase={playerView.phase}
          showdown={hand.showdown}
          scores={playerView.scores}
          gamesWon={playerView.gamesWon}
          vacasWon={playerView.vacasWon}
          matchWinnerTeam={playerView.matchWinnerTeam}
          lobby={lobby}
          manoSeat={hand.manoSeat}
          config={playerView.config}
          onContinue={() =>
            void dispatchGameAction({ type: "CONTINUE_AFTER_SHOWDOWN" })
          }
        />
      )}

      {hasMultipleHumans && lobby && (
        <TableQrInviteModal
          isOpen={showQrModal}
          pin={lobby.pin}
          serverInfo={hostServerInfo}
          selectedUrl={selectedQrUrl}
          onSelectUrl={selectQrUrl}
          onOpenHotspotGuide={() => setShowHotspotGuide(true)}
          onClose={() => setShowQrModal(false)}
        />
      )}

      <HotspotGuideModal
        isOpen={showHotspotGuide}
        onClose={() => setShowHotspotGuide(false)}
      />

      <RulesManualModal
        isOpen={showRulesManual}
        onClose={() => setShowRulesManual(false)}
      />
    </>
  );
}
