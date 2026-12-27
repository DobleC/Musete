import { invoke, Channel } from "@tauri-apps/api/core";
import { z } from "zod";
import {
  DiscoveredLanRoomSchema,
  HostInboundEventSchema,
  HostServerInfoSchema,
  LanInterfaceCandidateSchema,
  type DiscoveredLanRoom,
  type HostInboundEvent,
  type HostServerInfo,
  type LanInterfaceCandidate,
  type PlatformAdapter,
  type ReleaseWakeLockFn,
  type StartLanHostConfig,
  type StopScanFn,
  type UpdateLanHostMetadataConfig,
} from "./platform-adapter.types.js";
import { acquireScreenWakeLock } from "./wake-lock.js";

/**
 * Native Tauri v2 PlatformAdapter.
 * Uses `@tauri-apps/api/core` (`invoke` + `Channel`) exclusively and validates
 * all IPC boundary payloads with Zod.
 */
export class TauriPlatformAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;

  public canHostLanServer(): boolean {
    return true;
  }

  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> {
    const raw = await invoke<unknown>("get_lan_interfaces");
    return z.array(LanInterfaceCandidateSchema).parse(raw);
  }

  public async startLanHost(
    config: StartLanHostConfig,
    onInbound: (event: HostInboundEvent) => void
  ): Promise<HostServerInfo> {
    const channel = new Channel<unknown>();
    channel.onmessage = (rawEvent: unknown) => {
      const parsed = HostInboundEventSchema.safeParse(rawEvent);
      if (parsed.success) {
        onInbound(parsed.data);
      }
    };

    const rawInfo = await invoke<unknown>("start_lan_host", {
      params: {
        port: config.port,
        roomName: config.roomName,
        pin: config.pin,
        deckMode: config.deckMode,
        targetScore: config.targetScore,
      },
      onEvent: channel,
    });

    return HostServerInfoSchema.parse(rawInfo);
  }

  public async updateLanHostMetadata(
    config: UpdateLanHostMetadataConfig
  ): Promise<void> {
    await invoke<void>("update_lan_host_metadata", {
      params: {
        roomName: config.roomName,
        occupiedSeats: config.occupiedSeats,
        deckMode: config.deckMode,
        targetScore: config.targetScore,
      },
    });
  }

  public async stopLanHost(): Promise<void> {
    await invoke<void>("stop_lan_host");
  }

  public async sendToPeer(peerId: string, jsonPayload: string): Promise<void> {
    await invoke<void>("send_to_peer", { peerId, payload: jsonPayload });
  }

  public async disconnectPeer(peerId: string): Promise<void> {
    await invoke<void>("disconnect_peer", { peerId });
  }

  public async broadcastToPeers(jsonPayload: string): Promise<number> {
    const count = await invoke<unknown>("broadcast_to_peers", {
      payload: jsonPayload,
    });
    return z.number().int().nonnegative().parse(count);
  }

  public async scanLanRooms(
    onDiscovered: (room: DiscoveredLanRoom) => void
  ): Promise<StopScanFn> {
    const channel = new Channel<unknown>();
    channel.onmessage = (rawRoom: unknown) => {
      const parsed = DiscoveredLanRoomSchema.safeParse(rawRoom);
      if (parsed.success) {
        onDiscovered(parsed.data);
      }
    };

    await invoke<void>("start_mdns_scan", { onRoom: channel });

    return async () => {
      await invoke<void>("stop_mdns_scan");
    };
  }

  public async requestWakeLock(): Promise<ReleaseWakeLockFn> {
    return acquireScreenWakeLock();
  }
}
