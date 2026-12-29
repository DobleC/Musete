import {
  getTeamOfSeat,
  type CardId,
  type EngineDomainEvent,
  type GameAction,
} from "@musete/mus-engine";
import type {
  LobbyState,
  PublicHandView,
  PublicPlayerView,
} from "@musete/shared-protocol";
import type { TablePresentationState } from "../../presentation/useTablePresentation.js";
import type { AnimationSpeed } from "../../store/use-ui-preferences-store.js";
import { SideRivalRail } from "../cards/SideRivalRail.js";
import { TopPartnerPod } from "../cards/TopPartnerPod.js";
import { ViewerStatusStrip } from "../cards/ViewerStatusStrip.js";
import { BettingActionBar } from "./BettingActionBar.js";
import { DeckDealChoreographyLayer } from "./DeckDealChoreographyLayer.js";
import { FloatingTableMenu } from "./FloatingTableMenu.js";
import {
  HandTurnCounterBadge,
  LanceProgressStrip,
} from "./LanceTransitionPlaque.js";
import { PlayerHandFan } from "./PlayerHandFan.js";
import { TableCenterMat } from "./TableCenterMat.js";
import { TableCoinCluster } from "./TableCoinCluster.js";
import { FloatingSignalsTrigger } from "./TactileSignalsDrawer.js";
import {
  getPostreSeat,
  getRelativeTableSeats,
  getSeatDisplayName,
  isSeatActiveInTable,
  resolveVacaNumber,
  resolveViewAmarracos,
  resolveViewerActionSeat,
} from "./table-helpers.js";

export interface ActiveTableLayoutProps {
  readonly playerView: PublicPlayerView;
  readonly hand: PublicHandView;
  readonly lobby: LobbyState | null;
  readonly recentEvents: readonly EngineDomainEvent[];
  readonly presentation: TablePresentationState;
  readonly animationSpeed: AnimationSpeed;
  readonly selectedDiscards: readonly CardId[];
  readonly canSelectDiscards: boolean;
  readonly muted: boolean;
  readonly signalsSheetOpen: boolean;
  readonly onOpenSignals: () => void;
  readonly onToggleMute: () => void;
  readonly onOpenRules: () => void;
  readonly onOpenQrInvite?: (() => void) | undefined;
  readonly onToggleDiscardCard: (cardId: CardId) => void;
  readonly onClearDiscards: () => void;
  readonly onDispatchAction: (action: GameAction) => void;
  readonly onLeave?: (() => void) | undefined;
}

/**
 * Arquitectura Mobile-First Vertical (100dvh estricto, overflow-hidden) sin barra
 * superior redundante, menú flotante sobre el paño y barra inferior compacta (-45%).
 */
export function PortraitTableLayout({
  playerView,
  hand,
  lobby,
  presentation,
  animationSpeed,
  selectedDiscards,
  canSelectDiscards,
  muted,
  signalsSheetOpen,
  onOpenSignals,
  onToggleMute,
  onOpenRules,
  onOpenQrInvite,
  onToggleDiscardCard,
  onClearDiscards,
  onDispatchAction,
  onLeave,
}: ActiveTableLayoutProps) {
  const viewerSeat = playerView.viewerSeat;
  const viewerTeam = getTeamOfSeat(viewerSeat);
  const relSeats = getRelativeTableSeats(viewerSeat);
  const effectiveManoSeat = hand.musCorridoActive ? null : hand.manoSeat;
  const amarracos = resolveViewAmarracos(playerView);
  const revealedHands = presentation.revealRivalHands
    ? hand.showdown?.revealedHands
    : null;

  return (
    <div
      data-testid="game-table-screen"
      data-layout-mode="portrait-mobile"
      data-team-a-score={playerView.scores.TEAM_A}
      data-team-b-score={playerView.scores.TEAM_B}
      className="safe-table-viewport mx-auto flex w-full max-w-lg flex-col justify-between gap-1.5 bg-wood-950 select-none"
    >
      <main
        data-musete-felt="true"
        className="bg-felt-weave felt-tailor-stitch relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[var(--radius-shell)] border border-wood-700/85 px-2 py-2"
      >
        <FloatingSignalsTrigger
          signalsMode={playerView.config.signalsMode}
          signalsProhibited={hand.signalsProhibited}
          isOpen={signalsSheetOpen}
          onOpen={onOpenSignals}
        />

        <FloatingTableMenu
          gameNumber={playerView.gameNumber}
          deckMode={playerView.config.deckMode}
          targetScore={playerView.config.targetScore}
          scores={{
            TEAM_A: amarracos.teams.TEAM_A.totalScore,
            TEAM_B: amarracos.teams.TEAM_B.totalScore,
          }}
          gamesWon={playerView.gamesWon}
          vacasWon={playerView.vacasWon}
          viewerTeam={viewerTeam}
          canControlSpeed={!lobby || lobby.hostSeat === viewerSeat}
          muted={muted}
          onToggleMute={onToggleMute}
          onOpenRules={onOpenRules}
          onOpenQrInvite={onOpenQrInvite}
          onLeave={onLeave}
        />

        <DeckDealChoreographyLayer
          viewerSeat={viewerSeat}
          drawPileCount={hand.drawPileCount}
          presentation={presentation}
          animationSpeed={animationSpeed}
          density="portrait"
        />

        <div className="px-12 pt-3.5">
          <TopPartnerPod
            seat={relSeats.top}
            occupant={lobby?.seats[relSeats.top]}
            isActiveTurn={isSeatActiveInTable(relSeats.top, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={hand.seatStatuses[relSeats.top]}
            displayCardCount={presentation.landedSeatCounts[relSeats.top]}
            seatAmarracos={amarracos.seats[relSeats.top]}
            revealedCards={revealedHands?.[relSeats.top] ?? null}
            paresDeclared={presentation.presentedParesDeclarations[relSeats.top]}
            juegoDeclared={presentation.presentedJuegoDeclarations[relSeats.top]}
            speech={presentation.seatSpeeches[relSeats.top]}
          />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[76px_minmax(0,1fr)_76px] min-[390px]:grid-cols-[84px_minmax(0,1fr)_84px] items-center gap-1.5 py-1">
          <SideRivalRail
            side="left"
            seat={relSeats.left}
            occupant={lobby?.seats[relSeats.left]}
            isActiveTurn={isSeatActiveInTable(relSeats.left, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={hand.seatStatuses[relSeats.left]}
            displayCardCount={presentation.landedSeatCounts[relSeats.left]}
            seatAmarracos={amarracos.seats[relSeats.left]}
            revealedCards={revealedHands?.[relSeats.left] ?? null}
            paresDeclared={presentation.presentedParesDeclarations[relSeats.left]}
            juegoDeclared={presentation.presentedJuegoDeclarations[relSeats.left]}
            speech={presentation.seatSpeeches[relSeats.left]}
          />

          <TableCenterMat
            phase={presentation.presentedPhase}
            gameNumber={playerView.gameNumber}
            handNumber={hand.handNumber}
            previousDiscardsCount={hand.previousDiscardsCount}
            tableSubmittedDiscardsCount={presentation.tableSubmittedDiscardsCount}
            currentBetting={presentation.presentedCurrentBetting}
            completedLances={presentation.presentedCompletedLances}
            centerTransitionNotice={presentation.centerTransitionNotice}
            viewerTeam={viewerTeam}
            musCorridoActive={hand.musCorridoActive}
            signalsMode={playerView.config.signalsMode}
            signalsProhibited={hand.signalsProhibited}
            compact
          />

          <SideRivalRail
            side="right"
            seat={relSeats.right}
            occupant={lobby?.seats[relSeats.right]}
            isActiveTurn={isSeatActiveInTable(relSeats.right, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={hand.seatStatuses[relSeats.right]}
            displayCardCount={presentation.landedSeatCounts[relSeats.right]}
            seatAmarracos={amarracos.seats[relSeats.right]}
            revealedCards={revealedHands?.[relSeats.right] ?? null}
            paresDeclared={presentation.presentedParesDeclarations[relSeats.right]}
            juegoDeclared={presentation.presentedJuegoDeclarations[relSeats.right]}
            speech={presentation.seatSpeeches[relSeats.right]}
          />
        </div>

        <div
          data-testid="seat-slot-bottom"
          className="flex min-w-0 w-full shrink-0 flex-col items-center gap-0.5"
        >
          <TableCoinCluster
            seatAmarracos={amarracos.seats[viewerSeat]}
            placement="in-front-of-hand"
            density="hand-front"
          />

          <PlayerHandFan
            cards={hand.myHand}
            handNumber={hand.handNumber}
            canSelectDiscards={canSelectDiscards}
            allowZeroDiscard={hand.pereteForcedMus === true}
            selectedCardIds={selectedDiscards}
            pendingSubmittedCardIds={hand.myPendingDiscardIds}
            concealedSlots={presentation.viewerConcealedSlots}
            faceDownSlots={presentation.viewerFaceDownSlots}
            isDiscardPhase={playerView.phase === "DISCARD"}
            onToggleCard={onToggleDiscardCard}
            density="portrait"
          />

          <div className="flex max-w-full items-center justify-center gap-1.5">
            <LanceProgressStrip
              phase={presentation.presentedPhase}
              currentBetting={presentation.presentedCurrentBetting}
              completedLances={presentation.presentedCompletedLances}
              heraldLance={presentation.centerTransitionNotice?.heraldLance}
              animationSpeed={animationSpeed}
              compact
            />

            <ViewerStatusStrip
              viewerSeat={viewerSeat}
              displayName={getSeatDisplayName(lobby, viewerSeat)}
              isMano={effectiveManoSeat === viewerSeat}
              isPostre={
                effectiveManoSeat !== null &&
                getPostreSeat(effectiveManoSeat) === viewerSeat
              }
              musCorridoActive={hand.musCorridoActive}
              paresDeclared={presentation.presentedParesDeclarations[viewerSeat]}
              juegoDeclared={presentation.presentedJuegoDeclarations[viewerSeat]}
              speech={presentation.seatSpeeches[viewerSeat]}
            />

            <HandTurnCounterBadge
              vacaNumber={resolveVacaNumber(playerView)}
              gameNumber={playerView.gameNumber}
              handNumber={hand.handNumber}
              compact
            />
          </div>
        </div>
      </main>

      <BettingActionBar
        phase={presentation.presentedPhase}
        viewerSeat={viewerSeat}
        activeSeat={resolveViewerActionSeat(viewerSeat, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
        activeSeatName={
          presentation.presentedActiveSeat !== null
            ? getSeatDisplayName(lobby, presentation.presentedActiveSeat)
            : "Liquidación"
        }
        currentBetting={presentation.presentedCurrentBetting}
        selectedDiscards={selectedDiscards}
        hasSubmittedDiscards={hand.myPendingDiscardIds !== null}
        allowZeroDiscard={hand.pereteForcedMus === true}
        disabledByChoreography={presentation.isChoreographyActive}
        onClearDiscards={onClearDiscards}
        onDispatchAction={onDispatchAction}
        layoutMode="portrait-mobile"
      />
    </div>
  );
}
