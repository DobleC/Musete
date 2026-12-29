import { getTeamOfSeat, type SeatIndex } from "@musete/mus-engine";
import { BettingActionBar } from "./BettingActionBar.js";
import { DeckDealChoreographyLayer } from "./DeckDealChoreographyLayer.js";
import { FloatingTableMenu } from "./FloatingTableMenu.js";
import {
  HandTurnCounterBadge,
  LanceProgressStrip,
} from "./LanceTransitionPlaque.js";
import { LandscapeTableLayout } from "./LandscapeTableLayout.js";
import { PlayerHandFan } from "./PlayerHandFan.js";
import type { ActiveTableLayoutProps } from "./PortraitTableLayout.js";
import { RivalCardBackFan } from "./RivalCardBackFan.js";
import { TableCenterMat } from "./TableCenterMat.js";
import { TableCoinCluster } from "./TableCoinCluster.js";
import { TableSeatAvatar } from "./TableSeatAvatar.js";
import { FloatingSignalsTrigger } from "./TactileSignalsDrawer.js";
import {
  getRelativeTableSeats,
  getSeatDisplayName,
  isSeatActiveInTable,
  resolveVacaNumber,
  resolveViewAmarracos,
  resolveViewerActionSeat,
} from "./table-helpers.js";

export interface DesktopTableLayoutProps extends ActiveTableLayoutProps {
  readonly compactLandscape?: boolean;
}

/**
 * Mesa clásica en cruz para escritorio (1280x800+) sin barra superior redundante,
 * con menú flotante de 3 puntos sobre el paño y delegación a LandscapeTableLayout.
 */
export function DesktopTableLayout(props: DesktopTableLayoutProps) {
  if (props.compactLandscape) {
    return <LandscapeTableLayout {...props} />;
  }

  const {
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
  } = props;

  const viewerSeat = playerView.viewerSeat;
  const viewerTeam = getTeamOfSeat(viewerSeat);
  const relSeats = getRelativeTableSeats(viewerSeat);
  const effectiveManoSeat = hand.musCorridoActive ? null : hand.manoSeat;
  const amarracos = resolveViewAmarracos(playerView);
  const revealedHands = presentation.revealRivalHands
    ? hand.showdown?.revealedHands
    : null;

  const renderDesktopRivalPod = (
    seat: SeatIndex,
    slot: "top" | "left" | "right"
  ) => {
    const status = hand.seatStatuses[seat];
    const revealed = revealedHands?.[seat] ?? null;
    const horizontal = slot === "top";

    return (
      <div
        data-testid={`seat-slot-${slot}`}
        className="flex flex-col items-center gap-1"
      >
        <div
          className={
            horizontal
              ? "flex items-center justify-center gap-3"
              : "flex flex-col items-center gap-1.5"
          }
        >
          <TableSeatAvatar
            seat={seat}
            occupant={lobby?.seats[seat]}
            isViewer={false}
            isPartner={slot === "top"}
            isActiveTurn={isSeatActiveInTable(seat, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
            manoSeat={effectiveManoSeat}
            seatStatus={status}
            paresDeclared={presentation.presentedParesDeclarations[seat]}
            juegoDeclared={presentation.presentedJuegoDeclarations[seat]}
            speech={presentation.seatSpeeches[seat]}
            compact
          />
          <RivalCardBackFan
            cardCount={presentation.landedSeatCounts[seat]}
            revealedCards={revealed}
            seatIndex={seat}
          />
        </div>

        <TableCoinCluster
          seatAmarracos={amarracos.seats[seat]}
          placement="below-seat"
          density="desktop"
          edgeOrigin={slot}
        />
      </div>
    );
  };

  return (
    <div
      data-testid="game-table-screen"
      data-layout-mode="desktop-table"
      data-team-a-score={playerView.scores.TEAM_A}
      data-team-b-score={playerView.scores.TEAM_B}
      className="mx-auto flex h-dvh max-h-dvh w-full max-w-6xl flex-col justify-between gap-2 overflow-hidden bg-wood-950 px-4 py-2.5 select-none"
    >
      <main
        data-musete-felt="true"
        className="bg-felt-weave felt-tailor-stitch relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[var(--radius-shell)] border border-wood-700/85 px-5 py-3 shadow-[var(--shadow-frame)]"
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
          density="desktop"
        />

        <div className="flex shrink-0 justify-center px-16 pt-3.5">
          {renderDesktopRivalPod(relSeats.top, "top")}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-12 items-center gap-4">
          <div className="col-span-3 flex justify-center">
            {renderDesktopRivalPod(relSeats.left, "left")}
          </div>

          <div className="col-span-6">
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
            />
          </div>

          <div className="col-span-3 flex justify-center">
            {renderDesktopRivalPod(relSeats.right, "right")}
          </div>
        </div>

        <div
          data-testid="seat-slot-bottom"
          className="relative flex w-full shrink-0 items-end justify-end gap-4"
        >
          <div className="flex flex-1 flex-col items-center gap-1 pl-14">
            <TableCoinCluster
              seatAmarracos={amarracos.seats[viewerSeat]}
              placement="in-front-of-hand"
              density="desktop"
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
              density="desktop"
            />
          </div>

          <div className="flex shrink-0 items-end gap-2.5 pb-1">
            <TableSeatAvatar
              seat={viewerSeat}
              occupant={lobby?.seats[viewerSeat]}
              isViewer
              isActiveTurn={isSeatActiveInTable(viewerSeat, presentation.presentedPhase, presentation.presentedActiveSeat, hand)}
              manoSeat={effectiveManoSeat}
              seatStatus={hand.seatStatuses[viewerSeat]}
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
            />

            <HandTurnCounterBadge
              vacaNumber={resolveVacaNumber(playerView)}
              gameNumber={playerView.gameNumber}
              handNumber={hand.handNumber}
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
        layoutMode="desktop-table"
      />
    </div>
  );
}
