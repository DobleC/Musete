import { useRef, useState } from "react";
import type { DiscoveredLanRoom } from "../adapters/index.js";
import { HotspotWaveIcon, QrStampIcon } from "./icons/MusIcons.js";
import {
  StatusPlate,
  TactileButton,
  WoodInsetWell,
  WoodSurfacePanel,
} from "./ui/SurfacePrimitives.js";

export interface JoinRoomPanelProps {
  readonly canScanMdns: boolean;
  readonly isScanningMdns: boolean;
  readonly discoveredRooms: readonly DiscoveredLanRoom[];
  readonly initialHost?: string;
  readonly initialPin?: string;
  readonly onJoinRoom: (params: { hostInput: string; pin: string }) => void;
}

export function JoinRoomPanel({
  canScanMdns,
  isScanningMdns,
  discoveredRooms,
  initialHost = "192.168.1.50:6498",
  initialPin = "",
  onJoinRoom,
}: JoinRoomPanelProps) {
  const [manualHost, setManualHost] = useState(initialHost);
  const [manualPin, setManualPin] = useState(initialPin);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  const handleManualJoin = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!/^\d{4}$/.test(manualPin.trim())) return;
    onJoinRoom({ hostInput: manualHost, pin: manualPin.trim() });
  };

  const handleSelectDiscoveredRoom = (room: DiscoveredLanRoom): void => {
    if (room.occupiedSeats >= 4) return;
    const ip = room.addresses[0] ?? "127.0.0.1";
    const hostPort = `${ip}:${room.port}`;
    if (/^\d{4}$/.test(room.pin)) {
      onJoinRoom({ hostInput: hostPort, pin: room.pin });
      return;
    }
    setManualHost(hostPort);
    if (/^\d{4}$/.test(manualPin.trim())) {
      onJoinRoom({ hostInput: hostPort, pin: manualPin.trim() });
      return;
    }
    pinInputRef.current?.focus();
  };

  return (
    <WoodSurfacePanel
      as="section"
      className="flex flex-col p-5"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-wood-700/70 pb-3">
          <div className="flex items-center gap-2">
            <QrStampIcon size={20} className="text-brass-400" />
            <h2 className="font-display text-xl font-bold text-ivory-100">
              Unirse a sala
            </h2>
          </div>
          {canScanMdns && (
            <StatusPlate tone={isScanningMdns ? "sage" : "neutral"}>
              {isScanningMdns ? "Buscando en red local" : "Red local lista"}
            </StatusPlate>
          )}
        </div>

        {canScanMdns && (
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-ivory-200">
              Mesas abiertas cerca de ti
            </span>
            {discoveredRooms.length === 0 ? (
              <WoodInsetWell className="p-3.5 text-xs leading-relaxed text-ivory-300">
                Todavía no aparece ninguna mesa abierta en tu Wi-Fi. Escanea el código QR
                del anfitrión o escribe su dirección y pin abajo.
              </WoodInsetWell>
            ) : (
              <div className="space-y-2">
                {discoveredRooms.map((room) => {
                  const hasDirectPin = /^\d{4}$/.test(room.pin);
                  const isRoomFull = room.occupiedSeats >= 4;
                  const ip = room.addresses[0] ?? "127.0.0.1";
                  return (
                    <WoodInsetWell
                      key={room.fullname}
                      className="flex items-center justify-between gap-3 p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-ivory-100">
                          {room.roomName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-ivory-300 tabular-nums">
                          <span className="font-mono">
                            {hasDirectPin ? `Código ${room.pin}` : ip}
                          </span>
                          <span>·</span>
                          <span>{room.occupiedSeats}/4 asientos</span>
                        </div>
                      </div>
                      <TactileButton
                        variant="brass"
                        size="md"
                        disabled={isRoomFull}
                        data-testid={`join-discovered-room-${room.pin || ip}`}
                        onClick={() => handleSelectDiscoveredRoom(room)}
                      >
                        Sentarme
                      </TactileButton>
                    </WoodInsetWell>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={handleManualJoin}
          className="space-y-3 border-t border-wood-700/70 pt-3"
        >
          <span className="block text-sm font-semibold text-ivory-200">
            Acceso manual por dirección y código
          </span>

          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="manual-host-input"
                className="block text-xs font-medium text-ivory-300"
              >
                Dirección del anfitrión
              </label>
              <input
                id="manual-host-input"
                type="text"
                value={manualHost}
                onChange={(e) => setManualHost(e.target.value)}
                placeholder="192.168.43.1:6498"
                aria-label="Dirección IP y Puerto del Host"
                className="mt-1 min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-800 px-3.5 py-2 font-mono text-base text-ivory-100 tabular-nums focus:border-brass-400"
              />
            </div>

            <div>
              <label
                htmlFor="manual-pin-input"
                className="block text-xs font-medium text-ivory-300"
              >
                Pin
              </label>
              <input
                ref={pinInputRef}
                id="manual-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={manualPin}
                onChange={(e) => setManualPin(e.target.value.replace(/\D/g, ""))}
                placeholder="1234"
                aria-label="PIN de 4 dígitos"
                className="mt-1 min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-800 px-3.5 py-2 font-mono text-base font-semibold tracking-[0.14em] text-brass-300 tabular-nums focus:border-brass-400"
              />
            </div>
          </div>

          <TactileButton
            type="submit"
            variant="felt"
            size="lg"
            disabled={manualPin.trim().length !== 4}
            className="w-full"
          >
            <HotspotWaveIcon size={18} />
            <span>Unirse con código</span>
          </TactileButton>
        </form>
      </div>
    </WoodSurfacePanel>
  );
}
