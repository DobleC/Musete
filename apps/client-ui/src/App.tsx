import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { getPlatformAdapter } from "./adapters/index.js";
import { preloadAllCardAssets } from "./presentation/card-asset-preloader.js";
import {
  isPotentialLanHostHttpOrigin,
  probeSameOriginLanHostRoom,
  resolveQrWebGuestParams,
  useSessionStore,
  type HostedLanHealthInfo,
} from "./store/index.js";
import { sessionRuntime } from "./store/session-runtime.js";
import { HomeScreen } from "./components/HomeScreen.js";
import { LobbyScreen } from "./components/LobbyScreen.js";
import { GameTableScreen } from "./components/GameTableScreen.js";
import { QrGuestStatusScreen } from "./components/QrGuestStatusScreen.js";
import { HotspotWaveIcon } from "./components/icons/MusIcons.js";
import { TactileButton } from "./components/ui/SurfacePrimitives.js";

const LazyDebugToolsOverlay =
  import.meta.env.VITE_MUSETE_DEBUG === "true"
    ? lazy(() =>
        import("./debug/DebugToolsOverlay.js").then((m) => ({
          default: m.DebugToolsOverlay,
        }))
      )
    : null;

export function App() {
  const role = useSessionStore((s) => s.role);
  const hasLobby = useSessionStore((s) => s.lobby !== null);
  const isMatchActive = useSessionStore(
    (s) => s.playerView !== null && s.playerView.phase !== "LOBBY"
  );
  const connectionState = useSessionStore((s) => s.connectionState);
  const errorBanner = useSessionStore((s) => s.errorBanner);
  const savedSnapshot = useSessionStore((s) => s.savedSnapshot);
  const clearError = useSessionStore((s) => s.clearError);
  const startSoloMatchWithBots = useSessionStore((s) => s.startSoloMatchWithBots);
  const restoreSavedHostSession = useSessionStore((s) => s.restoreSavedHostSession);
  const joinRemoteLanRoom = useSessionStore((s) => s.joinRemoteLanRoom);

  const canHostLan = getPlatformAdapter().canHostLanServer();
  const qrGuestParams = useMemo(() => resolveQrWebGuestParams(), [role]);
  const qrWsUrl = qrGuestParams?.wsUrl ?? null;
  const qrPin = qrGuestParams?.pin ?? null;
  const autoJoinedQrKeyRef = useRef<string | null>(null);

  const [probingLanOrigin, setProbingLanOrigin] = useState<boolean>(
    () => !canHostLan && qrGuestParams === null && isPotentialLanHostHttpOrigin()
  );
  const [detectedLanHost, setDetectedLanHost] = useState<HostedLanHealthInfo | null>(null);
  const [manualBrowserPin, setManualBrowserPin] = useState<string | null>(null);

  useEffect(() => {
    if (canHostLan || qrGuestParams !== null || !probingLanOrigin) return undefined;
    let cancelled = false;
    void probeSameOriginLanHostRoom().then((found) => {
      if (cancelled) return;
      setDetectedLanHost(found);
      setProbingLanOrigin(false);
    });
    return () => {
      cancelled = true;
    };
  }, [canHostLan, qrGuestParams, probingLanOrigin]);

  const isLanBrowserGuest =
    qrGuestParams !== null || probingLanOrigin || detectedLanHost !== null;
  const isStandaloneWeb = !canHostLan && !isLanBrowserGuest;

  const isWaitingQrEntry =
    isLanBrowserGuest && (role === "NONE" || !hasLobby);

  useEffect(() => {
    if (isWaitingQrEntry) return;
    void preloadAllCardAssets();
  }, [isWaitingQrEntry]);

  useEffect(() => {
    if (!isStandaloneWeb) return undefined;
    if (role === "NONE" || !hasLobby) {
      if (savedSnapshot && savedSnapshot.matchState.phase !== "LOBBY") {
        void restoreSavedHostSession();
      } else {
        void startSoloMatchWithBots();
      }
      return () => {
        if (useSessionStore.getState().role === "NONE") {
          sessionRuntime.nextSessionEpoch();
        }
      };
    }
    return undefined;
  }, [isStandaloneWeb, role, hasLobby, savedSnapshot, restoreSavedHostSession, startSoloMatchWithBots]);

  useEffect(() => {
    if (!qrWsUrl || !qrPin) {
      autoJoinedQrKeyRef.current = null;
      return;
    }
    const joinKey = `${qrWsUrl}|${qrPin}`;
    if (autoJoinedQrKeyRef.current === joinKey) return;
    autoJoinedQrKeyRef.current = joinKey;
    void joinRemoteLanRoom({ wsUrl: qrWsUrl, pin: qrPin });
  }, [qrWsUrl, qrPin, joinRemoteLanRoom]);

  const isQrBootstrapPending =
    qrGuestParams !== null &&
    autoJoinedQrKeyRef.current !== `${qrGuestParams.wsUrl}|${qrGuestParams.pin}` &&
    role === "NONE" &&
    errorBanner === null;

  const activeGuestPin = qrGuestParams?.pin ?? manualBrowserPin;
  const activeGuestWsUrl = qrGuestParams?.wsUrl ?? detectedLanHost?.wsUrl ?? null;

  return (
    <div className="min-h-dvh bg-wood-950 text-ivory-100">
      {!isWaitingQrEntry && connectionState === "RECONNECTING" && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-2 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[var(--radius-control)] border border-brass-400/60 bg-wood-900/95 px-4 py-2 text-xs font-bold text-brass-300 shadow-[var(--shadow-frame)]"
        >
          <HotspotWaveIcon size={16} className="text-brass-400" />
          <span>Recuperando conexión con la mesa local...</span>
        </div>
      )}

      {!isWaitingQrEntry && errorBanner && (
        <div
          role="alert"
          className={`fixed right-3 left-3 z-50 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-[var(--radius-surface)] border border-terracotta-400/60 bg-wood-900/98 px-4 py-2.5 text-xs font-semibold text-ivory-100 shadow-[var(--shadow-card-lifted)] ${connectionState === "RECONNECTING" ? "top-14" : "top-2"}`}
        >
          <span className="leading-snug text-terracotta-400">{errorBanner}</span>
          <TactileButton
            variant="ghost"
            size="icon"
            onClick={clearError}
            aria-label="Cerrar alerta"
            className="shrink-0"
          >
            <X className="h-4 w-4" />
          </TactileButton>
        </div>
      )}

      {isWaitingQrEntry ? (
        <QrGuestStatusScreen
          pin={activeGuestPin}
          roomName={detectedLanHost?.roomName}
          isConnecting={
            probingLanOrigin ||
            isQrBootstrapPending ||
            connectionState === "CONNECTING" ||
            connectionState === "RECONNECTING"
          }
          statusMessage={errorBanner}
          onSubmitPin={
            detectedLanHost
              ? (enteredPin) => {
                  clearError();
                  setManualBrowserPin(enteredPin);
                  if (typeof window !== "undefined") {
                    window.history.replaceState({}, "", `/?pin=${enteredPin}`);
                  }
                  void joinRemoteLanRoom({
                    wsUrl: detectedLanHost.wsUrl,
                    pin: enteredPin,
                  });
                }
              : undefined
          }
          onRetry={() => {
            clearError();
            if (activeGuestWsUrl && activeGuestPin) {
              void joinRemoteLanRoom({
                wsUrl: activeGuestWsUrl,
                pin: activeGuestPin,
              });
            } else if (detectedLanHost) {
              setManualBrowserPin(null);
            }
          }}
        />
      ) : role === "NONE" || !hasLobby ? (
        isStandaloneWeb ? null : <HomeScreen />
      ) : isMatchActive ? (
        <GameTableScreen />
      ) : (
        <LobbyScreen />
      )}

      {LazyDebugToolsOverlay && (
        <Suspense fallback={null}>
          <LazyDebugToolsOverlay />
        </Suspense>
      )}
    </div>
  );
}
