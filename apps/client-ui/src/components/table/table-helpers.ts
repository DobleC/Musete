import {
  computePhysicalAmarracos,
  getEligibleMusSpeakers,
  type EngineDomainEvent,
  type LanceBettingState,
  type LanceId,
  type MatchPhase,
  type PhysicalAmarracosState,
  type SeatIndex,
  type TeamId,
} from "@musete/mus-engine";
import type { LobbyState, PublicHandView, PublicPlayerView, SeatOccupant } from "@musete/shared-protocol";

export {
  SIGNAL_CATALOG,
  formatBotProfileLabel,
  formatBotStyleName,
  formatSignalLabel,
  type SignalCatalogItem,
} from "./table-bot-signal-catalog.js";

export type VoiceBubbleTone = "ivory" | "brass" | "terracotta" | "ceremonial";

export interface SpeechDescriptor {
  readonly text: string;
  readonly tone: VoiceBubbleTone;
  readonly key: string;
}

export interface SpeechLookupOptions {
  readonly currentBetting?: LanceBettingState | null | undefined;
  readonly epoch?: number | undefined;
}

export function resolveVacaNumber(playerView: PublicPlayerView): number {
  const vacasA = playerView.vacasWon?.TEAM_A ?? 0;
  const vacasB = playerView.vacasWon?.TEAM_B ?? 0;
  const completedVacas = vacasA + vacasB;
  return playerView.matchWinnerTeam !== null
    ? Math.max(1, completedVacas)
    : completedVacas + 1;
}

export function resolveViewAmarracos(playerView: PublicPlayerView): PhysicalAmarracosState {
  const visibleTableScores = playerView.hand?.showdown?.preShowdownScores ?? playerView.scores;
  const pa = playerView.physicalAmarracos;
  if (
    pa &&
    pa.teams.TEAM_A.totalScore === visibleTableScores.TEAM_A &&
    pa.teams.TEAM_B.totalScore === visibleTableScores.TEAM_B &&
    pa.teams.TEAM_A.targetScore === playerView.config.targetScore
  ) {
    return pa;
  }
  return computePhysicalAmarracos(visibleTableScores, playerView.config.targetScore);
}

export interface RelativeTableSeats {
  readonly bottom: SeatIndex;
  readonly right: SeatIndex;
  readonly top: SeatIndex;
  readonly left: SeatIndex;
}

/**
 * Computes relative table seating counter-clockwise in Mus speaking order:
 * viewer (bottom) -> right ((viewer + 1) % 4) -> partner top ((viewer + 2) % 4) -> left ((viewer + 3) % 4).
 */
export function getRelativeTableSeats(viewerSeat: SeatIndex): RelativeTableSeats {
  return {
    bottom: viewerSeat,
    right: ((viewerSeat + 1) % 4) as SeatIndex,
    top: ((viewerSeat + 2) % 4) as SeatIndex,
    left: ((viewerSeat + 3) % 4) as SeatIndex,
  };
}

export function getPostreSeat(manoSeat: SeatIndex): SeatIndex {
  return ((manoSeat + 3) % 4) as SeatIndex;
}

export function isSeatActiveInTable(
  seat: SeatIndex,
  phase: MatchPhase,
  presentedActiveSeat: SeatIndex | null,
  hand: PublicHandView
): boolean {
  if (phase === "SPEAK_MUS" && !hand.musCorridoActive) {
    const eligible = getEligibleMusSpeakers(
      hand.manoSeat,
      false,
      {
        0: hand.seatStatuses[0].musDecision,
        1: hand.seatStatuses[1].musDecision,
        2: hand.seatStatuses[2].musDecision,
        3: hand.seatStatuses[3].musDecision,
      },
      hand.peretePrioritySeats
    );
    return eligible.includes(seat);
  }
  return presentedActiveSeat === seat;
}

export function resolveViewerActionSeat(
  viewerSeat: SeatIndex,
  phase: MatchPhase,
  presentedActiveSeat: SeatIndex | null,
  hand: PublicHandView
): SeatIndex | null {
  return isSeatActiveInTable(viewerSeat, phase, presentedActiveSeat, hand)
    ? viewerSeat
    : presentedActiveSeat;
}

export function getSeatDisplayName(lobby: LobbyState | null, seat: SeatIndex): string {
  const occ: SeatOccupant | undefined = lobby?.seats[seat];
  if (!occ || occ.kind === "EMPTY") return `Asiento ${seat + 1}`;
  return occ.displayName;
}

export function getLatestSpeechDescriptorForSeat(
  events: readonly EngineDomainEvent[],
  seat: SeatIndex,
  options?: SpeechLookupOptions
): SpeechDescriptor | null {
  const epoch = options?.epoch ?? 0;
  const currentBetting = options?.currentBetting ?? null;

  for (let i = events.length - 1; i >= 0; i -= 1) {
    const ev = events[i];
    if (!ev) continue;

    if (ev.type === "PERETE_FORCED_MUS" && ev.seats.includes(seat)) {
      return { text: "¡Perete!", tone: "ceremonial", key: `${seat}-${epoch}-${i}-perete` };
    }
    if (ev.type === "MUS_SPOKEN" && ev.seat === seat) {
      return ev.decision === "CORTAR_MUS"
        ? { text: "Corto", tone: "brass", key: `${seat}-${epoch}-${i}-corto` }
        : { text: "Mus", tone: "ivory", key: `${seat}-${epoch}-${i}-mus` };
    }
    if (ev.type === "DISCARD_SUBMITTED" && ev.seat === seat) {
      return { text: `Descarto ${ev.count}`, tone: "brass", key: `${seat}-${epoch}-${i}-desc-${ev.count}` };
    }
    if (ev.type === "LANCE_PASO_SPOKEN" && ev.seat === seat) {
      return { text: "Paso", tone: "ivory", key: `${seat}-${epoch}-${i}-paso-${ev.lance}` };
    }
    if (ev.type === "BET_PLACED" && ev.seat === seat) {
      if (ev.offer === "ORDAGO") {
        return { text: "¡Órdago!", tone: "ceremonial", key: `${seat}-${epoch}-${i}-ordago` };
      }
      const isRaise =
        currentBetting !== null &&
        currentBetting.lance === ev.lance &&
        currentBetting.previousCommittedBet > 0;
      return {
        text: isRaise ? `Reenvido +${ev.offer}` : `Envido ${ev.offer}`,
        tone: "brass",
        key: `${seat}-${epoch}-${i}-bet-${ev.offer}-${isRaise ? "r" : "e"}`,
      };
    }
    if (ev.type === "BET_RESPONSE" && ev.seat === seat) {
      return ev.response === "QUIERO"
        ? { text: "Quiero", tone: "brass", key: `${seat}-${epoch}-${i}-quiero` }
        : { text: "No quiero", tone: "terracotta", key: `${seat}-${epoch}-${i}-noquiero` };
    }
    if (ev.type === "JUEGO_DECLARED" && ev.seat === seat) {
      return ev.hasJuego
        ? { text: "Juego: Sí", tone: "brass", key: `${seat}-${epoch}-${i}-juego-1` }
        : { text: "Juego: No", tone: "ivory", key: `${seat}-${epoch}-${i}-juego-0` };
    }
    if (ev.type === "PARES_DECLARED" && ev.seat === seat) {
      return ev.hasPares
        ? { text: "Pares: Sí", tone: "brass", key: `${seat}-${epoch}-${i}-pares-1` }
        : { text: "Pares: No", tone: "ivory", key: `${seat}-${epoch}-${i}-pares-0` };
    }
  }
  return null;
}

export function getLatestSpeechForSeat(
  events: readonly EngineDomainEvent[],
  seat: SeatIndex
): string | null {
  return getLatestSpeechDescriptorForSeat(events, seat)?.text ?? null;
}

const PHASE_TITLES: Record<MatchPhase, string> = {
  LOBBY: "Sala de espera", SPEAK_MUS: "Hablar mus", DISCARD: "Descarte",
  LANCE_GRANDE: "La Grande", LANCE_CHICA: "La Chica", LANCE_PARES: "Los Pares",
  LANCE_JUEGO: "El Juego", LANCE_PUNTO: "El Punto", HAND_SHOWDOWN: "Recuento de mano",
  ORDAGO_SHOWDOWN: "Resolución de órdago", GAME_FINISHED: "Juego terminado", MATCH_FINISHED: "Vaca terminada",
};

const PHASE_SHORT_LABELS: Record<MatchPhase, string> = {
  LOBBY: "Sala", SPEAK_MUS: "Mus", DISCARD: "Descarte",
  LANCE_GRANDE: "Grande", LANCE_CHICA: "Chica", LANCE_PARES: "Pares",
  LANCE_JUEGO: "Juego", LANCE_PUNTO: "Punto", HAND_SHOWDOWN: "Recuento",
  ORDAGO_SHOWDOWN: "Órdago", GAME_FINISHED: "Fin juego", MATCH_FINISHED: "Fin vaca",
};

const LANCE_NAMES: Record<LanceId, string> = {
  GRANDE: "Grande", CHICA: "Chica", PARES: "Pares", JUEGO: "Juego", PUNTO: "Punto",
};

export function formatPhaseTitle(phase: MatchPhase): string { return PHASE_TITLES[phase]; }
export function formatPhaseShortLabel(phase: MatchPhase): string { return PHASE_SHORT_LABELS[phase]; }
export function formatLanceName(lance: LanceId): string { return LANCE_NAMES[lance]; }
export function formatTeamLabel(team: TeamId): string { return team === "TEAM_A" ? "Pareja A" : "Pareja B"; }

export function formatRelativeTeamLabel(team: TeamId, viewerTeam: TeamId): string {
  return team === viewerTeam ? "Nosotros" : "Ellos";
}
