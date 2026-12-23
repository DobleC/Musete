import type { EngineDomainEvent, LanceId, MatchPhase } from "@musete/mus-engine";

export type ContestedLancePhase =
  | "LANCE_GRANDE"
  | "LANCE_CHICA"
  | "LANCE_PARES"
  | "LANCE_JUEGO"
  | "LANCE_PUNTO";

export interface LanceHeraldDescriptor {
  readonly lance: LanceId;
  readonly phase: ContestedLancePhase;
  readonly title: string;
  readonly subtitle: string;
}

const HERALD_BY_PHASE: Readonly<Record<ContestedLancePhase, LanceHeraldDescriptor>> = {
  LANCE_GRANDE: {
    lance: "GRANDE",
    phase: "LANCE_GRANDE",
    title: "La Grande",
    subtitle: "",
  },
  LANCE_CHICA: {
    lance: "CHICA",
    phase: "LANCE_CHICA",
    title: "La Chica",
    subtitle: "",
  },
  LANCE_PARES: {
    lance: "PARES",
    phase: "LANCE_PARES",
    title: "Los Pares",
    subtitle: "",
  },
  LANCE_JUEGO: {
    lance: "JUEGO",
    phase: "LANCE_JUEGO",
    title: "El Juego",
    subtitle: "",
  },
  LANCE_PUNTO: {
    lance: "PUNTO",
    phase: "LANCE_PUNTO",
    title: "Al Punto",
    subtitle: "",
  },
};

const HERALD_BY_LANCE: Readonly<Record<LanceId, LanceHeraldDescriptor>> = {
  GRANDE: HERALD_BY_PHASE.LANCE_GRANDE,
  CHICA: HERALD_BY_PHASE.LANCE_CHICA,
  PARES: HERALD_BY_PHASE.LANCE_PARES,
  JUEGO: HERALD_BY_PHASE.LANCE_JUEGO,
  PUNTO: HERALD_BY_PHASE.LANCE_PUNTO,
};

export function isContestedLancePhase(phase: MatchPhase): phase is ContestedLancePhase {
  return (
    phase === "LANCE_GRANDE" ||
    phase === "LANCE_CHICA" ||
    phase === "LANCE_PARES" ||
    phase === "LANCE_JUEGO" ||
    phase === "LANCE_PUNTO"
  );
}

export function getLanceHeraldByPhase(phase: ContestedLancePhase): LanceHeraldDescriptor {
  return HERALD_BY_PHASE[phase];
}

export function getLanceHeraldById(lance: LanceId): LanceHeraldDescriptor {
  return HERALD_BY_LANCE[lance];
}

export function lanceIdToPhase(lance: LanceId): ContestedLancePhase {
  return HERALD_BY_LANCE[lance].phase;
}

export function lancesToHideDuringQuieroHold(
  lance: LanceId,
  paresRound: boolean,
  juegoRound: boolean
): readonly LanceId[] {
  const list: LanceId[] = [lance];
  if (paresRound && !list.includes("PARES")) list.push("PARES");
  if ((paresRound || juegoRound) && !list.includes("JUEGO")) list.push("JUEGO");
  return list;
}

/**
 * Returns the contested lance phase requiring a standalone LANCE_TRANSITION_PAUSE_MS
 * ceremony, avoiding duplicate pauses when LANCE_OMITTED(JUEGO -> PUNTO) is present.
 */
export function resolveStandaloneHeraldPhase(
  events: readonly EngineDomainEvent[]
): ContestedLancePhase | null {
  let targetPhase: ContestedLancePhase | null = null;
  let hasPuntoViaOmitted = false;

  for (const ev of events) {
    if (ev.type === "LANCE_OMITTED" && ev.nextTarget === "PUNTO") hasPuntoViaOmitted = true;
    if (ev.type === "PHASE_CHANGED") targetPhase = isContestedLancePhase(ev.to) ? ev.to : null;
  }

  return targetPhase === "LANCE_PUNTO" && hasPuntoViaOmitted ? null : targetPhase;
}

export function hasAnyContestedLanceEntry(events: readonly EngineDomainEvent[]): boolean {
  if (resolveStandaloneHeraldPhase(events) !== null) return true;
  return events.some((ev) => ev.type === "LANCE_OMITTED" && ev.nextTarget === "PUNTO");
}
