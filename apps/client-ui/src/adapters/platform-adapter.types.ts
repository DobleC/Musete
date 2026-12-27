import { z } from "zod";
import type { DeckMode, TargetScore } from "@musete/mus-engine";

export const LanInterfaceCandidateSchema = z.object({
  name: z.string(),
  ip: z.string(),
  priority: z.number().int(),
  kind: z.string(),
});

export type LanInterfaceCandidate = z.infer<typeof LanInterfaceCandidateSchema>;

export const HostServerInfoSchema = z.object({
  port: z.number().int(),
  pin: z.string(),
  roomName: z.string(),
  interfaces: z.array(LanInterfaceCandidateSchema),
  primaryUrl: z.string(),
  allUrls: z.array(z.string()),
});

export type HostServerInfo = z.infer<typeof HostServerInfoSchema>;

export const HostInboundEventSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("peerConnected"),
    peerId: z.string(),
    remoteAddr: z.string(),
  }),
  z.object({
    kind: z.literal("peerMessage"),
    peerId: z.string(),
    rawJson: z.string(),
  }),
  z.object({
    kind: z.literal("peerDisconnected"),
    peerId: z.string(),
  }),
]);

export type HostInboundEvent = z.infer<typeof HostInboundEventSchema>;

export const DiscoveredLanRoomSchema = z.object({
  fullname: z.string(),
  roomName: z.string(),
  pin: z.string(),
  addresses: z.array(z.string()),
  port: z.number().int(),
  occupiedSeats: z.number().int(),
  deckMode: z.string(),
  targetScore: z.number().int(),
  removed: z.boolean().optional(),
});

export type DiscoveredLanRoom = z.infer<typeof DiscoveredLanRoomSchema>;

export interface StartLanHostConfig {
  readonly port?: number;
  readonly roomName: string;
  readonly pin: string;
  readonly deckMode?: DeckMode;
  readonly targetScore?: TargetScore;
}

export interface UpdateLanHostMetadataConfig {
  readonly roomName?: string;
  readonly occupiedSeats: number;
  readonly deckMode: DeckMode;
  readonly targetScore: TargetScore;
}

export type StopScanFn = () => Promise<void>;
export type ReleaseWakeLockFn = () => Promise<void>;

export interface PlatformAdapter {
  readonly kind: "tauri" | "web";
  canHostLanServer(): boolean;
  getLanInterfaces(): Promise<LanInterfaceCandidate[]>;
  startLanHost(
    config: StartLanHostConfig,
    onInbound: (event: HostInboundEvent) => void
  ): Promise<HostServerInfo>;
  updateLanHostMetadata?(config: UpdateLanHostMetadataConfig): Promise<void>;
  stopLanHost(): Promise<void>;
  sendToPeer(peerId: string, jsonPayload: string): Promise<void>;
  disconnectPeer?(peerId: string): Promise<void>;
  broadcastToPeers(jsonPayload: string): Promise<number>;
  scanLanRooms(
    onDiscovered: (room: DiscoveredLanRoom) => void
  ): Promise<StopScanFn>;
  requestWakeLock(): Promise<ReleaseWakeLockFn>;
}
