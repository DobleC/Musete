import { useEffect, useState } from "react";
import { getPlatformAdapter } from "../adapters/index.js";
import {
  getSavedRoomName,
  saveRoomName,
  useSessionStore,
} from "../store/index.js";
import { JoinRoomPanel } from "./JoinRoomPanel.js";
import { HomeHeaderMasthead } from "./home/HomeHeaderMasthead.js";
import { SavedMatchBanner } from "./home/SavedMatchBanner.js";
import { RulesManualModal } from "./rules/RulesManualModal.js";
import { BarajaIcon, HotspotWaveIcon } from "./icons/MusIcons.js";
import {
  StatusPlate,
  TactileButton,
  WoodInsetWell,
  WoodSurfacePanel,
} from "./ui/SurfacePrimitives.js";

export function HomeScreen() {
  const displayName = useSessionStore((s) => s.displayName);
  const setDisplayName = useSessionStore((s) => s.setDisplayName);
  const discoveredRooms = useSessionStore((s) => s.discoveredRooms);
  const isScanningMdns = useSessionStore((s) => s.isScanningMdns);
  const savedSnapshot = useSessionStore((s) => s.savedSnapshot);
  const startHostLanRoom = useSessionStore((s) => s.startHostLanRoom);
  const restoreSavedHostSession = useSessionStore((s) => s.restoreSavedHostSession);
  const discardSavedSnapshot = useSessionStore((s) => s.discardSavedSnapshot);
  const joinRemoteLanRoom = useSessionStore((s) => s.joinRemoteLanRoom);
  const startRoomDiscovery = useSessionStore((s) => s.startRoomDiscovery);
  const refreshRoomDiscovery = useSessionStore((s) => s.refreshRoomDiscovery);
  const stopRoomDiscovery = useSessionStore((s) => s.stopRoomDiscovery);

  const adapter = getPlatformAdapter();
  const canHostLan = adapter.canHostLanServer();

  const [roomName, setRoomName] = useState(
    () => getSavedRoomName() || "Musete"
  );
  const [showRulesManual, setShowRulesManual] = useState(false);

  const handleRoomNameChange = (value: string): void => {
    setRoomName(value);
    saveRoomName(value);
  };

  useEffect(() => {
    if (!canHostLan) return undefined;
    void startRoomDiscovery();

    const onWakeOrNetwork = (): void => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      void refreshRoomDiscovery();
    };

    window.addEventListener("focus", onWakeOrNetwork);
    window.addEventListener("online", onWakeOrNetwork);
    document.addEventListener("visibilitychange", onWakeOrNetwork);

    return () => {
      window.removeEventListener("focus", onWakeOrNetwork);
      window.removeEventListener("online", onWakeOrNetwork);
      document.removeEventListener("visibilitychange", onWakeOrNetwork);
      void stopRoomDiscovery();
    };
  }, [canHostLan, startRoomDiscovery, refreshRoomDiscovery, stopRoomDiscovery]);

  return (
    <main className="safe-menu-screen mx-auto max-w-5xl space-y-5">
      {savedSnapshot && (
        <SavedMatchBanner
          snapshot={savedSnapshot}
          onResume={() => void restoreSavedHostSession()}
          onDiscard={discardSavedSnapshot}
        />
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-5">
          <HomeHeaderMasthead
            onOpenRulesManual={() => setShowRulesManual(true)}
          />

          <WoodSurfacePanel
            as="section"
            className="flex flex-col justify-center p-4 sm:p-5"
          >
            <label
              htmlFor="player-name-input"
              className="block text-sm font-semibold text-ivory-200"
            >
              Nombre
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={24}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej. Carlos"
              className="mt-2 min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-800 px-3.5 py-2.5 text-base font-semibold text-ivory-100 placeholder:text-ivory-300/50 focus:border-brass-400"
            />
          </WoodSurfacePanel>

          <WoodSurfacePanel
            as="section"
            className="flex flex-col p-5"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-wood-700/70 pb-3">
                <div className="flex items-center gap-2.5">
                  <BarajaIcon size={22} className="text-brass-400" />
                  <h2 className="font-display text-xl font-bold text-ivory-100">
                    Crear sala
                  </h2>
                </div>
                <StatusPlate tone="brass">Anfitrión o Solitario</StatusPlate>
              </div>

              <p className="text-sm leading-relaxed text-ivory-200">
                Abre una sala local para poder jugar con hasta otros 3 jugadores o CPUs.
              </p>

              <WoodInsetWell className="p-3.5">
                <label
                  htmlFor="room-name-input"
                  className="block text-sm font-semibold text-ivory-200"
                >
                  Nombre de la mesa
                </label>
                <input
                  id="room-name-input"
                  type="text"
                  maxLength={32}
                  value={roomName}
                  onChange={(e) => handleRoomNameChange(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-950 px-3.5 py-2 text-base font-medium text-ivory-100 focus:border-brass-400"
                />
              </WoodInsetWell>
            </div>

            <div className="mt-5">
              <TactileButton
                variant="felt"
                size="lg"
                onClick={() => void startHostLanRoom(roomName)}
                className="w-full"
              >
                <HotspotWaveIcon size={18} className="text-brass-300" />
                <span>Abrir mesa local</span>
              </TactileButton>
            </div>
          </WoodSurfacePanel>
        </div>

        <JoinRoomPanel
          canScanMdns={canHostLan}
          isScanningMdns={isScanningMdns}
          discoveredRooms={discoveredRooms}
          onJoinRoom={({ hostInput, pin }) =>
            void joinRemoteLanRoom({ hostInput, pin })
          }
        />
      </div>

      <RulesManualModal
        isOpen={showRulesManual}
        onClose={() => setShowRulesManual(false)}
      />
    </main>
  );
}
