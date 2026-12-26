import { useEffect, useRef, useState } from "react";
import {
  getPlatformAdapter,
  type HostServerInfo,
  type LanInterfaceCandidate,
} from "../adapters/index.js";
import { CopiedCheckIcon, CopyRectIcon } from "./icons/LobbySeatIcons.js";
import { HotspotWaveIcon, QrStampIcon } from "./icons/MusIcons.js";
import {
  IvoryPaperSheet,
  TactileButton,
  WoodInsetWell,
  WoodSurfacePanel,
} from "./ui/SurfacePrimitives.js";

export interface QrInviteCardProps {
  readonly pin: string;
  readonly serverInfo: HostServerInfo | null;
  readonly selectedUrl: string | null;
  readonly onSelectUrl: (url: string) => void;
  readonly onOpenHotspotGuide: () => void;
}

function buildInviteUrl(ip: string, port: number, pin: string): string {
  return `http://${ip}:${port}/?pin=${pin}`;
}

function areInterfacesEqual(
  a: readonly LanInterfaceCandidate[] | null,
  b: readonly LanInterfaceCandidate[]
): boolean {
  if (!a || a.length !== b.length) return false;
  return a.every(
    (item, idx) => item.ip === b[idx]?.ip && item.kind === b[idx]?.kind
  );
}

export function QrInviteCard({
  pin,
  serverInfo,
  selectedUrl,
  onSelectUrl,
  onOpenHotspotGuide,
}: QrInviteCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [liveInterfaces, setLiveInterfaces] = useState<
    readonly LanInterfaceCandidate[] | null
  >(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!serverInfo) {
      setLiveInterfaces(null);
      return;
    }
    const adapter = getPlatformAdapter();
    if (!adapter.canHostLanServer()) return;

    let cancelled = false;
    const refreshInterfaces = async (): Promise<void> => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      try {
        const fresh = await adapter.getLanInterfaces();
        if (!cancelled && fresh.length > 0) {
          setLiveInterfaces((prev) =>
            areInterfacesEqual(prev, fresh) ? prev : fresh
          );
        }
      } catch {
        // Ignore transient interface lookup errors
      }
    };

    void refreshInterfaces();
    const intervalId = window.setInterval(() => void refreshInterfaces(), 3000);
    const onVisibilityOrFocus = (): void => void refreshInterfaces();
    window.addEventListener("focus", onVisibilityOrFocus);
    window.addEventListener("online", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onVisibilityOrFocus);
      window.removeEventListener("online", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
    };
  }, [serverInfo]);

  const effectiveInterfaces =
    liveInterfaces && liveInterfaces.length > 0
      ? liveInterfaces
      : (serverInfo?.interfaces ?? []);

  const wifiIface =
    effectiveInterfaces.find((i) => i.kind === "wifi") ??
    effectiveInterfaces.find(
      (i) => i.kind === "lan" || i.kind === "private-lan"
    );
  const hotspotIface = effectiveInterfaces.find((i) => i.kind === "hotspot");

  const wifiUrl =
    serverInfo && wifiIface
      ? buildInviteUrl(wifiIface.ip, serverInfo.port, pin)
      : null;
  const hotspotUrl =
    serverInfo && hotspotIface
      ? buildInviteUrl(hotspotIface.ip, serverInfo.port, pin)
      : null;

  const coexistingWifiAndHotspot = Boolean(wifiUrl && hotspotUrl);

  const validCandidateUrls = serverInfo
    ? effectiveInterfaces.length > 0
      ? effectiveInterfaces.map((i) =>
          buildInviteUrl(i.ip, serverInfo.port, pin)
        )
      : serverInfo.allUrls
    : [];

  const validSelectedUrl =
    selectedUrl &&
    (validCandidateUrls.length === 0 ||
      validCandidateUrls.includes(selectedUrl))
      ? selectedUrl
      : null;

  const originFallback =
    typeof window !== "undefined" &&
    !window.location.origin.includes("tauri.localhost") &&
    !window.location.origin.startsWith("tauri:")
      ? `${window.location.origin}/?pin=${pin}`
      : null;

  const activeUrl =
    validSelectedUrl ??
    wifiUrl ??
    hotspotUrl ??
    serverInfo?.primaryUrl ??
    originFallback ??
    `http://127.0.0.1:6498/?pin=${pin}`;

  useEffect(() => {
    let cancelled = false;
    void import("qrcode")
      .then((mod) => {
        const qrApi = "default" in mod && mod.default ? mod.default : mod;
        return qrApi.toDataURL(activeUrl, {
          width: 220,
          margin: 1,
          color: { dark: "#16110E", light: "#F6F0E2" },
        });
      })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeUrl]);

  const handleCopy = async (): Promise<void> => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(activeUrl);
        setCopied(true);
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
          copyTimerRef.current = null;
          setCopied(false);
        }, 1800);
      } catch {
        // Ignore clipboard errors
      }
    }
  };

  return (
    <WoodSurfacePanel as="section" className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-wood-700/70 pb-3">
        <div className="flex items-center gap-2">
          <QrStampIcon size={20} className="text-brass-400" />
          <h2 className="font-display text-lg font-bold text-ivory-100">
            Pase de entrada a la mesa
          </h2>
        </div>
        <TactileButton variant="felt" size="md" onClick={onOpenHotspotGuide}>
          <HotspotWaveIcon size={16} className="text-brass-300" />
          <span>¿Cómo jugar sin Wi-Fi?</span>
        </TactileButton>
      </div>

      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-stretch">
        <IvoryPaperSheet className="flex h-44 w-44 shrink-0 items-center justify-center p-2.5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Código QR para unirse a la sala con PIN ${pin}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs font-medium text-ink-700">
              Preparando sello QR...
            </span>
          )}
        </IvoryPaperSheet>

        <div className="w-full min-w-0 flex-1 space-y-3.5 text-center sm:text-left">
          <div>
            <span className="block text-xs font-semibold text-ivory-300">
              Código de acceso de 4 cifras
            </span>
            <div
              data-testid="room-pin-badge"
              className="mt-0.5 font-mono text-[28px] font-semibold tracking-[0.14em] text-brass-400 tabular-nums"
            >
              {pin}
            </div>
          </div>

          {coexistingWifiAndHotspot && wifiUrl && hotspotUrl && (
            <div data-testid="qr-network-mode-selector">
              <span className="block text-xs font-semibold text-ivory-300">
                Red del código QR
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <TactileButton
                  data-testid="qr-network-wifi"
                  variant={activeUrl === wifiUrl ? "brass" : "wood"}
                  size="md"
                  onClick={() => onSelectUrl(wifiUrl)}
                >
                  Wi-Fi
                </TactileButton>
                <TactileButton
                  data-testid="qr-network-hotspot"
                  variant={activeUrl === hotspotUrl ? "brass" : "wood"}
                  size="md"
                  onClick={() => onSelectUrl(hotspotUrl)}
                >
                  Punto de acceso
                </TactileButton>
              </div>
            </div>
          )}

          <div className="min-w-0">
            <span className="block text-xs font-semibold text-ivory-300">
              Enlace para navegadores
            </span>
            <div className="mt-1.5 flex min-w-0 items-center gap-2">
              <WoodInsetWell className="min-w-0 flex-1 overflow-x-auto px-3 py-2.5">
                <code
                  data-testid="qr-active-url"
                  className="block whitespace-nowrap font-mono text-[13px] text-ivory-100 select-all tabular-nums"
                >
                  {activeUrl}
                </code>
              </WoodInsetWell>
              <TactileButton
                variant="wood"
                size="icon"
                onClick={() => void handleCopy()}
                aria-label={copied ? "Enlace copiado" : "Copiar enlace de invitación"}
                title={copied ? "Copiado" : "Copiar enlace de invitación"}
                className="shrink-0"
              >
                {copied ? (
                  <CopiedCheckIcon size={18} className="text-sage-300" />
                ) : (
                  <CopyRectIcon size={18} className="text-ivory-100" />
                )}
              </TactileButton>
            </div>
          </div>
        </div>
      </div>
    </WoodSurfacePanel>
  );
}
