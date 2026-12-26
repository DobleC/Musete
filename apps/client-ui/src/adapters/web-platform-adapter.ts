import type {
  DiscoveredLanRoom,
  HostInboundEvent,
  HostServerInfo,
  LanInterfaceCandidate,
  PlatformAdapter,
  ReleaseWakeLockFn,
  StartLanHostConfig,
  StopScanFn,
} from "./platform-adapter.types.js";
import { acquireScreenWakeLock } from "./wake-lock.js";

/**
 * Browser / Mobile PWA PlatformAdapter.
 * Used when a guest player scans the Host QR code from Safari or Chrome,
 * or when playing Solo vs. Bots in a standalone browser.
 */
export class WebPlatformAdapter implements PlatformAdapter {
  public readonly kind = "web" as const;

  public canHostLanServer(): boolean {
    return false;
  }

  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> {
    return [];
  }

  public async startLanHost(
    _config: StartLanHostConfig,
    _onInbound: (event: HostInboundEvent) => void
  ): Promise<HostServerInfo> {
    throw new Error(
      "Hosting a LAN server requires the native Musete Tauri application."
    );
  }

  public async stopLanHost(): Promise<void> {
    // No-op in web browser
  }

  public async sendToPeer(_peerId: string, _jsonPayload: string): Promise<void> {
    throw new Error("WebPlatformAdapter cannot send direct host peer payloads.");
  }

  public async disconnectPeer(_peerId: string): Promise<void> {
    // No-op in web browser
  }

  public async broadcastToPeers(_jsonPayload: string): Promise<number> {
    return 0;
  }

  public async scanLanRooms(
    _onDiscovered: (room: DiscoveredLanRoom) => void
  ): Promise<StopScanFn> {
    // Web browsers cannot bind raw UDP multicast 224.0.0.251:5353 sockets;
    // Web guests connect directly via QR code URL parameters or manual IP:Port + PIN.
    return async () => {};
  }

  public async requestWakeLock(): Promise<ReleaseWakeLockFn> {
    return acquireScreenWakeLock();
  }
}
