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
import { normalizeRestoredLobbyConnections } from "./lobby-seat-queries.js";

export { normalizeRestoredLobbyConnections };

export const LOCAL_HOST_PEER_ID = "__HOST_LOCAL__";
export const MAX_AUTH_FAILURES_PER_PEER = 5;

export type PeerTransitionResult =
  | { readonly ok: true; readonly seat: SeatIndex; readonly lobby: LobbyState }
  | { readonly ok: false; readonly code: string; readonly message: string; readonly shouldDisconnectPeer?: boolean };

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
  public readonly disconnectedAtBySeat: Record<SeatIndex, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  private readonly peerToSeat = new Map<string, SeatIndex>();
  private readonly seatToPeer = new Map<SeatIndex, string>();
  private readonly bannedPeers = new Set<string>();
  private readonly kickedTokens = new Set<string>();
  private readonly failedAuthByPeer = new Map<string, number>();

  public constructor(
    initialTokens?: Record<SeatIndex, string>,
    initialSeqBySeat?: Record<SeatIndex, number>,
    initialHostSeat: SeatIndex = 0
  ) {
    this.seatTokens = initialTokens
      ? { ...initialTokens }
      : { 0: generateReconnectToken(0), 1: generateReconnectToken(1), 2: generateReconnectToken(2), 3: generateReconnectToken(3) };
    this.lastProcessedSeqBySeat = initialSeqBySeat ? { ...initialSeqBySeat } : { 0: -1, 1: -1, 2: -1, 3: -1 };
    this.bindPeerToSeat(LOCAL_HOST_PEER_ID, initialHostSeat);
  }

  public bindPeerToSeat(peerId: string, seat: SeatIndex): void {
    const oldPeer = this.seatToPeer.get(seat);
    if (oldPeer && oldPeer !== peerId) this.peerToSeat.delete(oldPeer);
    this.peerToSeat.set(peerId, seat);
    this.seatToPeer.set(seat, peerId);
    this.disconnectedAtBySeat[seat] = 0;
    this.failedAuthByPeer.delete(peerId);
  }

  public unbindPeer(peerId: string, nowMs: number = Date.now()): SeatIndex | undefined {
    this.failedAuthByPeer.delete(peerId);
    const seat = this.peerToSeat.get(peerId);
    if (seat !== undefined) {
      this.peerToSeat.delete(peerId);
      this.seatToPeer.delete(seat);
      this.disconnectedAtBySeat[seat] = nowMs;
    }
    return seat;
  }

  public getSeatByPeer(peerId: string): SeatIndex | undefined { return this.peerToSeat.get(peerId); }
  public getPeerBySeat(seat: SeatIndex): string | undefined { return this.seatToPeer.get(seat); }
  public findSeatByToken(token: string): SeatIndex | undefined { return SEATS.find((s) => this.seatTokens[s] === token); }

  private recordAuthFailure(peerId: string): boolean {
    if (peerId === LOCAL_HOST_PEER_ID) return false;
    const count = (this.failedAuthByPeer.get(peerId) ?? 0) + 1;
    this.failedAuthByPeer.set(peerId, count);
    return count >= MAX_AUTH_FAILURES_PER_PEER;
  }

  private rejectBanned(): PeerTransitionResult {
    return { ok: false, code: "KICKED_FROM_ROOM", message: "El anfitrión te ha retirado de la mesa.", shouldDisconnectPeer: true };
  }

  public tryJoinRoom(
    peerId: string,
    lobby: LobbyState,
    msg: Extract<ClientMessage, { type: "JOIN_ROOM" }>,
    isActiveMatch = false,
    nowMs: number = Date.now()
  ): PeerTransitionResult {
    if (this.bannedPeers.has(peerId)) return this.rejectBanned();
    if (msg.pin !== lobby.pin) {
      return { ok: false, code: "INVALID_PIN", message: "El código PIN de 4 dígitos no coincide con la sala.", shouldDisconnectPeer: this.recordAuthFailure(peerId) };
    }

    const existingSeat = this.getSeatByPeer(peerId);
    if (existingSeat !== undefined) return { ok: true, seat: existingSeat, lobby };

    const emptySeat = findAvailableSeatForJoin(lobby, msg.preferredSeat);
    const disconnectedSeat = emptySeat === null
      ? findDisconnectedHumanSeatForRejoin(lobby, msg.displayName, { disconnectedAtBySeat: this.disconnectedAtBySeat, nowMs, isActiveMatch })
      : null;
    const seat = emptySeat ?? disconnectedSeat;

    if (seat === null) {
      return { ok: false, code: "ROOM_FULL", message: "La mesa ya tiene los 4 asientos ocupados." };
    }

    this.seatTokens[seat] = generateReconnectToken(seat);
    this.bindPeerToSeat(peerId, seat);

    if (disconnectedSeat !== null) {
      this.lastProcessedSeqBySeat[seat] = -1;
      const prevOcc = lobby.seats[seat];
      return {
        ok: true,
        seat,
        lobby: prevOcc.kind === "HUMAN" ? { ...lobby, seats: { ...lobby.seats, [seat]: { ...prevOcc, connected: true } } } : lobby,
      };
    }

    const baseName = normalizeBasePlayerName(msg.displayName);
    return {
      ok: true,
      seat,
      lobby: recomputeLobbyDisplayNames({
        ...lobby,
        seats: { ...lobby.seats, [seat]: { kind: "HUMAN", seat, baseName, displayName: baseName, connected: true, isHost: seat === lobby.hostSeat } },
      }),
    };
  }

  public tryReconnectSession(
    peerId: string,
    lobby: LobbyState,
    msg: Extract<ClientMessage, { type: "RECONNECT_SESSION" }>
  ): PeerTransitionResult {
    if (this.bannedPeers.has(peerId) || this.kickedTokens.has(msg.reconnectToken)) return this.rejectBanned();
    if (msg.pin !== lobby.pin) {
      return { ok: false, code: "INVALID_PIN", message: "El PIN de reconexión no coincide.", shouldDisconnectPeer: this.recordAuthFailure(peerId) };
    }

    const matchedSeat = this.findSeatByToken(msg.reconnectToken);
    if (matchedSeat === undefined || (matchedSeat === lobby.hostSeat && peerId !== LOCAL_HOST_PEER_ID) || lobby.seats[matchedSeat].kind !== "HUMAN") {
      return { ok: false, code: "INVALID_RECONNECT_TOKEN", message: "Sesión expirada o token inválido.", shouldDisconnectPeer: this.recordAuthFailure(peerId) };
    }

    this.bindPeerToSeat(peerId, matchedSeat);
    this.lastProcessedSeqBySeat[matchedSeat] = -1;
    const occ = lobby.seats[matchedSeat];
    return { ok: true, seat: matchedSeat, lobby: { ...lobby, seats: { ...lobby.seats, [matchedSeat]: { ...occ, connected: true } } } };
  }

  public trySelectSeat(peerId: string, lobby: LobbyState, targetSeat: SeatIndex): PeerTransitionResult | null {
    const currentSeat = this.getSeatByPeer(peerId);
    if (currentSeat === undefined || currentSeat === targetSeat) return null;
    if (lobby.seats[targetSeat].kind !== "EMPTY") {
      return { ok: false, code: "SEAT_OCCUPIED", message: "Ese asiento ya está ocupado." };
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
    this.disconnectedAtBySeat[targetSeat] = 0;

    return {
      ok: true,
      seat: targetSeat,
      lobby: recomputeLobbyDisplayNames({
        ...lobby,
        seats: { ...lobby.seats, [currentSeat]: { kind: "EMPTY", seat: currentSeat }, [targetSeat]: { ...currentOcc, seat: targetSeat } },
      }),
    };
  }

  public swapSeats(lobby: LobbyState, seatA: SeatIndex, seatB: SeatIndex): SeatSwapPeerUpdate | null {
    if (seatA === seatB || (lobby.seats[seatA].kind === "EMPTY" && lobby.seats[seatB].kind === "EMPTY")) return null;

    const [peerA, peerB] = [this.seatToPeer.get(seatA), this.seatToPeer.get(seatB)];
    this.seatToPeer.delete(seatA);
    this.seatToPeer.delete(seatB);
    if (peerA !== undefined) { this.peerToSeat.set(peerA, seatB); this.seatToPeer.set(seatB, peerA); }
    if (peerB !== undefined) { this.peerToSeat.set(peerB, seatA); this.seatToPeer.set(seatA, peerB); }

    const [tokenA, seqA, discA] = [this.seatTokens[seatA], this.lastProcessedSeqBySeat[seatA], this.disconnectedAtBySeat[seatA]];
    this.seatTokens[seatA] = this.seatTokens[seatB]; this.seatTokens[seatB] = tokenA;
    this.lastProcessedSeqBySeat[seatA] = this.lastProcessedSeqBySeat[seatB]; this.lastProcessedSeqBySeat[seatB] = seqA;
    this.disconnectedAtBySeat[seatA] = this.disconnectedAtBySeat[seatB]; this.disconnectedAtBySeat[seatB] = discA;

    const movedPeers: Array<{ peerId: string; seat: SeatIndex }> = [];
    if (peerA !== undefined) movedPeers.push({ peerId: peerA, seat: seatB });
    if (peerB !== undefined) movedPeers.push({ peerId: peerB, seat: seatA });
    return { lobby: swapLobbySeats(lobby, seatA, seatB), movedPeers };
  }

  public leaveSeat(peerId: string, lobby: LobbyState, isActiveMatch: boolean): LobbyState | null {
    const seat = this.unbindPeer(peerId, 0);
    if (seat === undefined || seat === lobby.hostSeat) return null;
    this.seatTokens[seat] = generateReconnectToken(seat);
    this.lastProcessedSeqBySeat[seat] = -1;
    this.disconnectedAtBySeat[seat] = 0;

    if (!isActiveMatch) {
      return recomputeLobbyDisplayNames({ ...lobby, seats: { ...lobby.seats, [seat]: { kind: "EMPTY", seat } } });
    }
    const occ = lobby.seats[seat];
    return occ.kind === "HUMAN" ? { ...lobby, seats: { ...lobby.seats, [seat]: { ...occ, connected: false } } } : lobby;
  }

  public kickSeat(lobby: LobbyState, targetSeat: SeatIndex): KickSeatResult | null {
    if (targetSeat === lobby.hostSeat || lobby.seats[targetSeat].kind === "EMPTY") return null;
    this.kickedTokens.add(this.seatTokens[targetSeat]);
    const kickedPeerId = this.seatToPeer.get(targetSeat);
    if (kickedPeerId !== undefined) {
      this.peerToSeat.delete(kickedPeerId);
      this.seatToPeer.delete(targetSeat);
      if (kickedPeerId !== LOCAL_HOST_PEER_ID) this.bannedPeers.add(kickedPeerId);
    }
    this.seatTokens[targetSeat] = generateReconnectToken(targetSeat);
    this.lastProcessedSeqBySeat[targetSeat] = -1;
    this.disconnectedAtBySeat[targetSeat] = 0;

    return {
      lobby: recomputeLobbyDisplayNames({ ...lobby, seats: { ...lobby.seats, [targetSeat]: { kind: "EMPTY", seat: targetSeat } } }),
      kickedPeerId,
    };
  }
}
