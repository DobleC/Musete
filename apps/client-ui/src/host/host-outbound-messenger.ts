import {
  SEATS,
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

  public sendToPeer(peerId: string, message: ServerMessage): void {
    if (peerId === LOCAL_HOST_PEER_ID) {
      this.loopback.deliverFromHost(message);
      return;
    }
    void this.adapter.sendToPeer(peerId, JSON.stringify(message)).catch(() => {});
  }

  public rejectPeer(peerId: string, code: string, message: string): void {
    this.sendToPeer(peerId, { type: "ACTION_REJECTED", code, message });
  }

  public sendWelcomeToPeer(
    peerId: string,
    seat: SeatIndex,
    lobby: LobbyState,
    matchState: MatchState
  ): void {
    this.sendToPeer(peerId, {
      type: "WELCOME_SESSION",
      assignedSeat: seat,
      reconnectToken: this.peers.seatTokens[seat],
      lobby,
      playerView: matchState.phase === "LOBBY" ? null : projectPlayerView(matchState, seat),
    });
  }

  public broadcastToAllSeats(message: ServerMessage): void {
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (peerId) this.sendToPeer(peerId, message);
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

  public broadcastLobbyUpdate(lobby: LobbyState): void {
    this.broadcastToAllSeats({ type: "LOBBY_UPDATED", lobby });
  }

  public syncPlayerViews(
    seq: number,
    matchState: MatchState,
    events: readonly EngineDomainEvent[]
  ): void {
    for (const seat of SEATS) {
      const peerId = this.peers.getPeerBySeat(seat);
      if (!peerId) continue;
      this.sendToPeer(peerId, {
        type: "PLAYER_VIEW_SYNC",
        seq,
        playerView: projectPlayerView(matchState, seat),
        events: sanitizeEventsForSeat(events, seat),
      });
    }
  }
}
