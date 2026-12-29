import { getTeamOfSeat } from "@musete/mus-engine";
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
import type { ActiveTableLayoutProps } from "./PortraitTableLayout.js";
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

/**
 * Vista horizontal compacta bloqueada a 100dvh para teléfonos apaisados (ej. 844x390),
 * sin barra superior redundante y dividiendo la franja inferior entre Mano Propia y ActionBar.
 */
export function LandscapeTableLayout({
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
      data-layout-mode="landscape-compact"
      data-team-a-score={playerView.scores.TEAM_A}
      data-team-b-score={playerView.scores.TEAM_B}
      className="safe-table-viewport mx-auto flex w-full max-w-5xl flex-col justify-between bg-wood-950 select-none"
    >
      <main
        data-musete-felt="true"
        className="bg-felt-weave felt-tailor-stitch relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[var(--radius-shell)] border border-wood-700/85 px-2.5 py-1.5"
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
          density="landscape"
        />

        <div className="px-16 pt-1.5">
          <TopPartnerPod
            seat={relSeats.top}
            occupant={lobby?.seats[relSeats.top]}
            isActiveTurn={isSeatActiveInTable(relSeats.top, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={hand.seatStatuses[relSeats.top]}
            displayCardCount={presentation.landedSeatCounts[relSeats.top]}
            seatAmarracos={amarracos.seats[relSeats.top]}
            coinDensity="landscape"
            revealedCards={revealedHands?.[relSeats.top] ?? null}
            paresDeclared={presentation.presentedParesDeclarations[relSeats.top]}
            juegoDeclared={presentation.presentedJuegoDeclarations[relSeats.top]}
            speech={presentation.seatSpeeches[relSeats.top]}
          />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[108px_minmax(0,1fr)_108px] items-center gap-2.5 py-0.5">
          <SideRivalRail
            side="left"
            seat={relSeats.left}
            occupant={lobby?.seats[relSeats.left]}
            isActiveTurn={isSeatActiveInTable(relSeats.left, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={hand.seatStatuses[relSeats.left]}
            displayCardCount={presentation.landedSeatCounts[relSeats.left]}
            seatAmarracos={amarracos.seats[relSeats.left]}
            coinDensity="landscape"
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
            landscapeRow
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
            coinDensity="landscape"
            revealedCards={revealedHands?.[relSeats.right] ?? null}
            paresDeclared={presentation.presentedParesDeclarations[relSeats.right]}
            juegoDeclared={presentation.presentedJuegoDeclarations[relSeats.right]}
            speech={presentation.seatSpeeches[relSeats.right]}
          />
        </div>

        <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
          <div
            data-testid="seat-slot-bottom"
            className="flex min-w-0 shrink-0 flex-col items-center gap-0.5 pl-1"
          >
            <TableCoinCluster
              seatAmarracos={amarracos.seats[viewerSeat]}
              placement="in-front-of-hand"
              density="landscape"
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
              density="landscape"
            />
          </div>

          <div className="flex min-w-0 w-full flex-col items-stretch gap-1">
            <div className="flex flex-wrap items-center justify-center gap-2">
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
                compact
              />

              <LanceProgressStrip
                phase={presentation.presentedPhase}
                currentBetting={presentation.presentedCurrentBetting}
                completedLances={presentation.presentedCompletedLances}
                heraldLance={presentation.centerTransitionNotice?.heraldLance}
                animationSpeed={animationSpeed}
                compact
              />

              <HandTurnCounterBadge
                vacaNumber={resolveVacaNumber(playerView)}
                gameNumber={playerView.gameNumber}
                handNumber={hand.handNumber}
                compact
              />
            </div>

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
              layoutMode="landscape-compact"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
