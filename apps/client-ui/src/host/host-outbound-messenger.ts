import {
  SEATS,
  computePhysicalAmarracos,
  type EngineDomainEvent,
  type MatchState,
  type SeatIndex,
} from "@musete/mus-engine";
import {
  projectPlayerView,
  sanitizeEventsForSeat,
  type LobbyState,
  type ServerMessage,
} from "@musete/shared-protocol";
import type { PlatformAdapter } from "../adapters/platform-adapter.types.js";
import type { LocalLoopbackTransport } from "../adapters/local-loopback-transport.js";
import { LOCAL_HOST_PEER_ID, type HostPeerRegistry } from "./host-peer-registry.js";

export class HostOutboundMessenger {
  public constructor(
    private readonly adapter: PlatformAdapter,
    private readonly loopback: LocalLoopbackTransport,
    private readonly peers: HostPeerRegistry
  ) {}

  public syncHostDiscoveryMetadata(lobby: LobbyState): void {
    if (!this.adapter.updateLanHostMetadata) return;
    const occupied = SEATS.filter((s) => {
      const occ = lobby.seats[s];
      return occ.kind === "BOT" || (occ.kind === "HUMAN" && occ.connected);
    }).length;
    void this.adapter
      .updateLanHostMetadata({
        roomName: lobby.roomName,
        occupiedSeats: Math.max(1, occupied),
        deckMode: lobby.rules.deckMode,
        targetScore: lobby.rules.targetScore,
      })
      .catch(() => {});
  }

  public sendToPeer(peerId: string, message: ServerMessage): void {
    if (peerId === LOCAL_HOST_PEER_ID) {
      this.loopback.deliverFromHost(message);
      return;
    }
    void this.adapter.sendToPeer(peerId, JSON.stringify(message)).catch(() => {});
  }

  public async sendToPeerAsync(peerId: string, message: ServerMessage): Promise<void> {
    if (peerId === LOCAL_HOST_PEER_ID) {
      this.loopback.deliverFromHost(message);
      return;
    }
    await this.adapter.sendToPeer(peerId, JSON.stringify(message)).catch(() => {});
  }

  public disconnectPeer(peerId: string): void {
    if (peerId === LOCAL_HOST_PEER_ID || !this.adapter.disconnectPeer) return;
    void this.adapter.disconnectPeer(peerId).catch(() => {});
  }

  public kickAndDisconnectPeer(peerId: string, message: string): void {
    if (peerId === LOCAL_HOST_PEER_ID) return;
    const p = this.adapter.sendToPeer(peerId, JSON.stringify({ type: "KICKED_FROM_ROOM", message }));
    void p.then(() => this.disconnectPeer(peerId), () => this.disconnectPeer(peerId));
  }

  public rejectPeer(peerId: string, code: string, message: string, closeSocket = false): void {
    if (closeSocket && peerId !== LOCAL_HOST_PEER_ID) {
      const p = this.adapter.sendToPeer(peerId, JSON.stringify({ type: "ACTION_REJECTED", code, message }));
      void p.then(() => this.disconnectPeer(peerId), () => this.disconnectPeer(peerId));
      return;
    }
    this.sendToPeer(peerId, { type: "ACTION_REJECTED", code, message });
  }

  public sendWelcomeToPeer(
    peerId: string,
    seat: SeatIndex,
    lobby: LobbyState,
    matchState: MatchState
  ): void {
    this.syncHostDiscoveryMetadata(lobby);
    this.sendToPeer(peerId, {
      type: "WELCOME_SESSION",
      assignedSeat: seat,
      reconnectToken: this.peers.seatTokens[seat],
      lobby,
      playerView: matchState.phase === "LOBBY" ? null : projectPlayerView(matchState, seat),
    });
  }

  public broadcastToAllSeats(
    message: ServerMessage,
    excludePeerIds?: ReadonlySet<string>
  ): void {
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (peerId && !excludePeerIds?.has(peerId)) {
        this.sendToPeer(peerId, message);
      }
    }
  }

  public broadcastToRemotePeers(message: ServerMessage): void {
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (peerId && peerId !== LOCAL_HOST_PEER_ID) {
        this.sendToPeer(peerId, message);
      }
    }
  }

  public async broadcastToRemotePeersAsync(message: ServerMessage): Promise<void> {
    const sends: Promise<void>[] = [];
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (peerId && peerId !== LOCAL_HOST_PEER_ID) {
        sends.push(this.sendToPeerAsync(peerId, message));
      }
    }
    await Promise.all(sends);
  }

  public broadcastLobbyUpdate(
    lobby: LobbyState,
    excludePeerIds?: ReadonlySet<string>
  ): void {
    this.syncHostDiscoveryMetadata(lobby);
    this.broadcastToAllSeats({ type: "LOBBY_UPDATED", lobby }, excludePeerIds);
  }

  public syncPlayerViews(
    seq: number,
    matchState: MatchState,
    events: readonly EngineDomainEvent[]
  ): void {
    const sharedAmarracos = computePhysicalAmarracos(
      matchState.scores,
      matchState.config.targetScore
    );
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (!peerId) continue;
      this.sendToPeer(peerId, {
        type: "PLAYER_VIEW_SYNC",
        seq,
        playerView: projectPlayerView(matchState, seat, sharedAmarracos),
        events: sanitizeEventsForSeat(events, seat),
      });
    }
  }
}
