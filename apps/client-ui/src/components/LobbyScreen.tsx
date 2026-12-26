import { useState } from "react";
import { getPlatformAdapter } from "../adapters/index.js";
import { canHostStartMatch } from "../host/lobby-seat-queries.js";
import { resolveQrWebGuestParams, useSessionStore } from "../store/index.js";
import { PartnerSeatsGrid } from "./PartnerSeatsGrid.js";
import { QrInviteCard } from "./QrInviteCard.js";
import { RoomRulesForm } from "./RoomRulesForm.js";
import { HotspotGuideModal } from "./HotspotGuideModal.js";
import { ReglamentoBookIcon } from "./icons/MusIcons.js";
import { RulesManualModal } from "./rules/RulesManualModal.js";
import {
  StatusPlate,
  TactileButton,
  WoodShellCard,
  WoodSurfacePanel,
} from "./ui/SurfacePrimitives.js";

export function LobbyScreen() {
  const role = useSessionStore((s) => s.role);
  const lobby = useSessionStore((s) => s.lobby);
  const assignedSeat = useSessionStore((s) => s.assignedSeat);
  const hostServerInfo = useSessionStore((s) => s.hostServerInfo);
  const selectedQrUrl = useSessionStore((s) => s.selectedQrUrl);
  const setDisplayName = useSessionStore((s) => s.setDisplayName);
  const selectQrUrl = useSessionStore((s) => s.selectQrUrl);
  const selectSeat = useSessionStore((s) => s.selectSeat);
  const swapSeats = useSessionStore((s) => s.swapSeats);
  const kickPlayer = useSessionStore((s) => s.kickPlayer);
  const renamePlayer = useSessionStore((s) => s.renamePlayer);
  const configureBotSeat = useSessionStore((s) => s.configureBotSeat);
  const updateRoomRules = useSessionStore((s) => s.updateRoomRules);
  const dispatchGameAction = useSessionStore((s) => s.dispatchGameAction);
  const leaveSession = useSessionStore((s) => s.leaveSession);

  const [showHotspotGuide, setShowHotspotGuide] = useState(false);
  const [showRulesManual, setShowRulesManual] = useState(false);

  if (!lobby) return null;

  const canHostLan = getPlatformAdapter().canHostLanServer();
  const isHost = assignedSeat !== null && assignedSeat === lobby.hostSeat;
  const canStart = canHostStartMatch(lobby);
  const canLeaveRoom =
    canHostLan && role !== "SOLO_LOCAL" && resolveQrWebGuestParams() === null;
  const showQrInvite =
    role === "GUEST_LAN" || (role === "HOST_LAN" && canHostLan);
  const onlyCpuSeats = role === "SOLO_LOCAL" || !canHostLan;

  const roleLabel =
    role === "GUEST_LAN" ? "Invitado en mesa" : "Anfitrión de mesa";

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 pb-28 sm:pt-7 sm:pb-28">
      <WoodShellCard
        as="header"
        className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPlate tone="brass">{roleLabel}</StatusPlate>
          </div>
          <h1 className="mt-1 truncate font-display text-[clamp(1.35rem,3vw,1.75rem)] font-bold leading-tight text-ivory-100">
            {lobby.roomName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <TactileButton
            variant="wood"
            size="md"
            onClick={() => setShowRulesManual(true)}
          >
            <ReglamentoBookIcon size={18} className="text-brass-400" />
            <span>Reglamento</span>
          </TactileButton>

          {canLeaveRoom && (
            <TactileButton
              variant="terracotta"
              size="md"
              onClick={() => void leaveSession()}
            >
              Salir de la sala
            </TactileButton>
          )}
        </div>
      </WoodShellCard>

      {showQrInvite && (
        <QrInviteCard
          pin={lobby.pin}
          serverInfo={hostServerInfo}
          selectedUrl={selectedQrUrl}
          onSelectUrl={selectQrUrl}
          onOpenHotspotGuide={() => setShowHotspotGuide(true)}
        />
      )}

      <PartnerSeatsGrid
        lobby={lobby}
        mySeat={assignedSeat}
        isHost={isHost}
        onlyCpuSeats={onlyCpuSeats}
        onSelectSeat={(seat) => void selectSeat(seat)}
        onSwapSeats={(seatA, seatB) => void swapSeats(seatA, seatB)}
        onKickPlayer={(seat) => void kickPlayer(seat)}
        onRenamePlayer={(seat, name) => {
          if (assignedSeat === seat) {
            setDisplayName(name);
          }
          void renamePlayer(seat, name);
        }}
        onConfigureBot={(seat, profile) => void configureBotSeat(seat, profile)}
      />

      <RoomRulesForm
        rules={lobby.rules}
        canEdit={isHost}
        onUpdateRules={(partial) => void updateRoomRules(partial)}
      />

      <WoodSurfacePanel
        as="section"
        className="sticky bottom-3 z-20 flex items-center justify-center border-brass-400/35 p-4 sm:p-5"
      >
        {isHost ? (
          <TactileButton
            variant="felt"
            size="lg"
            disabled={!canStart}
            onClick={() => void dispatchGameAction({ type: "START_MATCH" })}
            className="w-full max-w-xs border-sage-300/45 text-center sm:w-auto sm:min-w-[200px]"
          >
            <span>Empezar</span>
          </TactileButton>
        ) : (
          <StatusPlate tone="brass" className="px-3 py-2 text-xs">
            Esperando a que el anfitrión reparta la primera mano
          </StatusPlate>
        )}
      </WoodSurfacePanel>

      <HotspotGuideModal
        isOpen={showHotspotGuide}
        onClose={() => setShowHotspotGuide(false)}
      />

      <RulesManualModal
        isOpen={showRulesManual}
        onClose={() => setShowRulesManual(false)}
      />
    </main>
  );
}
