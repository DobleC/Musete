import { SEATS, type SeatIndex } from "@musete/mus-engine";
import type { ClientMessage, LobbyState } from "@musete/shared-protocol";
import {
  findAvailableSeatForJoin,
  findDisconnectedHumanSeatForRejoin,
  generateReconnectToken,
} from "./host-lobby-manager.js";
import {
  normalizeBasePlayerName,
  recomputeLobbyDisplayNames,
  swapLobbySeats,
} from "./host-lobby-names.js";

export const LOCAL_HOST_PEER_ID = "__HOST_LOCAL__";

export type PeerTransitionResult =
  | {
      readonly ok: true;
      readonly seat: SeatIndex;
      readonly lobby: LobbyState;
      readonly notifyConnectionChange?: { seat: SeatIndex; connected: boolean };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly message: string;
    };

export interface SeatSwapPeerUpdate {
  readonly lobby: LobbyState;
  readonly movedPeers: ReadonlyArray<{ readonly peerId: string; readonly seat: SeatIndex }>;
}

export interface KickSeatResult {
  readonly lobby: LobbyState;
  readonly kickedPeerId: string | undefined;
}

export class HostPeerRegistry {
  public readonly seatTokens: Record<SeatIndex, string>;
  public readonly lastProcessedSeqBySeat: Record<SeatIndex, number>;
  private readonly peerToSeat = new Map<string, SeatIndex>();
  private readonly seatToPeer = new Map<SeatIndex, string>();

  public constructor(
    initialTokens?: Record<SeatIndex, string>,
    initialSeqBySeat?: Record<SeatIndex, number>,
    initialHostSeat: SeatIndex = 0
  ) {
    this.seatTokens = initialTokens
      ? { ...initialTokens }
      : {
          0: generateReconnectToken(0),
          1: generateReconnectToken(1),
          2: generateReconnectToken(2),
          3: generateReconnectToken(3),
        };
    this.lastProcessedSeqBySeat = initialSeqBySeat
      ? { ...initialSeqBySeat }
      : { 0: -1, 1: -1, 2: -1, 3: -1 };

    this.bindPeerToSeat(LOCAL_HOST_PEER_ID, initialHostSeat);
  }

  public bindPeerToSeat(peerId: string, seat: SeatIndex): void {
    const oldPeer = this.seatToPeer.get(seat);
    if (oldPeer && oldPeer !== peerId) {
      this.peerToSeat.delete(oldPeer);
    }
    this.peerToSeat.set(peerId, seat);
    this.seatToPeer.set(seat, peerId);
  }

  public unbindPeer(peerId: string): SeatIndex | undefined {
    const seat = this.peerToSeat.get(peerId);
    if (seat !== undefined) {
      this.peerToSeat.delete(peerId);
      this.seatToPeer.delete(seat);
    }
    return seat;
  }

  public getSeatByPeer(peerId: string): SeatIndex | undefined {
    return this.peerToSeat.get(peerId);
  }

  public getPeerBySeat(seat: SeatIndex): string | undefined {
    return this.seatToPeer.get(seat);
  }

  public findSeatByToken(token: string): SeatIndex | undefined {
    return SEATS.find((s) => this.seatTokens[s] === token);
  }

  public tryJoinRoom(
    peerId: string,
    lobby: LobbyState,
    msg: Extract<ClientMessage, { type: "JOIN_ROOM" }>
  ): PeerTransitionResult {
    if (msg.pin !== lobby.pin) {
      return {
        ok: false,
        code: "INVALID_PIN",
        message: "El código PIN de 4 dígitos no coincide con la sala.",
      };
    }

    const existingSeat = this.getSeatByPeer(peerId);
    if (existingSeat !== undefined) {
      return { ok: true, seat: existingSeat, lobby };
    }

    const emptySeat = findAvailableSeatForJoin(lobby, msg.preferredSeat);
    const disconnectedSeat =
      emptySeat === null ? findDisconnectedHumanSeatForRejoin(lobby, msg.displayName) : null;
    const seat = emptySeat ?? disconnectedSeat;

    if (seat === null) {
      return {
        ok: false,
        code: "ROOM_FULL",
        message: "La mesa ya tiene los 4 asientos ocupados.",
      };
    }

    this.seatTokens[seat] = generateReconnectToken(seat);
    this.bindPeerToSeat(peerId, seat);

    if (disconnectedSeat !== null) {
      this.lastProcessedSeqBySeat[seat] = -1;
      const prevOcc = lobby.seats[seat];
      const updatedLobby: LobbyState =
        prevOcc.kind === "HUMAN"
          ? {
              ...lobby,
              seats: { ...lobby.seats, [seat]: { ...prevOcc, connected: true } },
            }
          : lobby;
      return {
        ok: true,
        seat,
        lobby: updatedLobby,
        notifyConnectionChange: { seat, connected: true },
      };
    }

    const baseName = normalizeBasePlayerName(msg.displayName);

    const updatedLobby = recomputeLobbyDisplayNames({
      ...lobby,
      seats: {
        ...lobby.seats,
        [seat]: {
          kind: "HUMAN",
          seat,
          baseName,
          displayName: baseName,
          connected: true,
          isHost: seat === lobby.hostSeat,
        },
      },
    });
    return { ok: true, seat, lobby: updatedLobby };
  }

  public tryReconnectSession(
    peerId: string,
    lobby: LobbyState,
    msg: Extract<ClientMessage, { type: "RECONNECT_SESSION" }>
  ): PeerTransitionResult {
    if (msg.pin !== lobby.pin) {
      return {
        ok: false,
        code: "INVALID_PIN",
        message: "El PIN de reconexión no coincide.",
      };
    }

    const matchedSeat = this.findSeatByToken(msg.reconnectToken);
    if (matchedSeat === undefined) {
      return {
        ok: false,
        code: "INVALID_RECONNECT_TOKEN",
        message: "Sesión expirada o token inválido.",
      };
    }

    this.bindPeerToSeat(peerId, matchedSeat);
    this.lastProcessedSeqBySeat[matchedSeat] = -1;
    const occ = lobby.seats[matchedSeat];
    const updatedLobby: LobbyState =
      occ.kind === "HUMAN"
        ? {
            ...lobby,
            seats: { ...lobby.seats, [matchedSeat]: { ...occ, connected: true } },
          }
        : lobby;

    return {
      ok: true,
      seat: matchedSeat,
      lobby: updatedLobby,
      notifyConnectionChange: { seat: matchedSeat, connected: true },
    };
  }

  public trySelectSeat(
    peerId: string,
    lobby: LobbyState,
    targetSeat: SeatIndex
  ): PeerTransitionResult | null {
    const currentSeat = this.getSeatByPeer(peerId);
    if (currentSeat === undefined || currentSeat === targetSeat) return null;

    if (lobby.seats[targetSeat].kind !== "EMPTY") {
      return {
        ok: false,
        code: "SEAT_OCCUPIED",
        message: "Ese asiento ya está ocupado.",
      };
    }

    const currentOcc = lobby.seats[currentSeat];
    if (currentOcc.kind !== "HUMAN" || currentOcc.isHost) return null;

    this.peerToSeat.set(peerId, targetSeat);
    this.seatToPeer.delete(currentSeat);
    this.seatToPeer.set(targetSeat, peerId);
    this.seatTokens[targetSeat] = this.seatTokens[currentSeat];
    this.seatTokens[currentSeat] = generateReconnectToken(currentSeat);
    this.lastProcessedSeqBySeat[targetSeat] = this.lastProcessedSeqBySeat[currentSeat];
    this.lastProcessedSeqBySeat[currentSeat] = -1;

    const updatedLobby = recomputeLobbyDisplayNames({
      ...lobby,
      seats: {
        ...lobby.seats,
        [currentSeat]: { kind: "EMPTY", seat: currentSeat },
        [targetSeat]: { ...currentOcc, seat: targetSeat },
      },
    });
    return { ok: true, seat: targetSeat, lobby: updatedLobby };
  }

  public swapSeats(
    lobby: LobbyState,
    seatA: SeatIndex,
    seatB: SeatIndex
  ): SeatSwapPeerUpdate | null {
    if (seatA === seatB) return null;
    if (lobby.seats[seatA].kind === "EMPTY" && lobby.seats[seatB].kind === "EMPTY") {
      return null;
    }

    const peerA = this.seatToPeer.get(seatA);
    const peerB = this.seatToPeer.get(seatB);
    this.seatToPeer.delete(seatA);
    this.seatToPeer.delete(seatB);
    if (peerA !== undefined) {
      this.peerToSeat.set(peerA, seatB);
      this.seatToPeer.set(seatB, peerA);
    }
    if (peerB !== undefined) {
      this.peerToSeat.set(peerB, seatA);
      this.seatToPeer.set(seatA, peerB);
    }

    const tokenA = this.seatTokens[seatA];
    this.seatTokens[seatA] = this.seatTokens[seatB];
    this.seatTokens[seatB] = tokenA;

    const seqA = this.lastProcessedSeqBySeat[seatA];
    this.lastProcessedSeqBySeat[seatA] = this.lastProcessedSeqBySeat[seatB];
    this.lastProcessedSeqBySeat[seatB] = seqA;

    const movedPeers: Array<{ peerId: string; seat: SeatIndex }> = [];
    if (peerA !== undefined) movedPeers.push({ peerId: peerA, seat: seatB });
    if (peerB !== undefined) movedPeers.push({ peerId: peerB, seat: seatA });

    return { lobby: swapLobbySeats(lobby, seatA, seatB), movedPeers };
  }

  public kickSeat(lobby: LobbyState, targetSeat: SeatIndex): KickSeatResult | null {
    if (targetSeat === lobby.hostSeat) return null;
    const occ = lobby.seats[targetSeat];
    if (occ.kind === "EMPTY") return null;

    const kickedPeerId = this.seatToPeer.get(targetSeat);
    if (kickedPeerId !== undefined) {
      this.peerToSeat.delete(kickedPeerId);
      this.seatToPeer.delete(targetSeat);
    }
    this.seatTokens[targetSeat] = generateReconnectToken(targetSeat);
    this.lastProcessedSeqBySeat[targetSeat] = -1;

    const nextLobby = recomputeLobbyDisplayNames({
      ...lobby,
      seats: { ...lobby.seats, [targetSeat]: { kind: "EMPTY", seat: targetSeat } },
    });
    return { lobby: nextLobby, kickedPeerId };
  }
}

export function normalizeRestoredLobbyConnections(lobby: LobbyState): LobbyState {
  const mapSeat = (seat: SeatIndex) => {
    const occ = lobby.seats[seat];
    if (occ.kind !== "HUMAN") return occ;
    return { ...occ, connected: occ.isHost || seat === lobby.hostSeat };
  };
  return recomputeLobbyDisplayNames({
    ...lobby,
    seats: {
      0: mapSeat(0),
      1: mapSeat(1),
      2: mapSeat(2),
      3: mapSeat(3),
    },
  });
}
