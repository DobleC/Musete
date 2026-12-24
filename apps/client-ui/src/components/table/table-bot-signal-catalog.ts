import type { BotProfile, SignalCode } from "@musete/mus-engine";

export function formatBotStyleName(profile: BotProfile): string {
  switch (profile) {
    case "EXTREMA":
      return "Profesional";
    case "OPTIMA":
      return "Avanzada";
    case "ESTANDAR":
      return "Formal";
    case "PRUDENTE":
      return "Piedrera";
    case "FAROLERO":
      return "Bravucona";
  }
}

export function formatBotProfileLabel(profile: BotProfile): string {
  return `CPU ${formatBotStyleName(profile)}`;
}

export interface SignalCatalogItem {
  readonly code: SignalCode;
  readonly label: string;
  readonly gestureHint: string;
}

export const SIGNAL_CATALOG: readonly SignalCatalogItem[] = [
  { code: "DOS_REYES", label: "2 Reyes", gestureHint: "Morder labio inferior" },
  { code: "TRES_REYES", label: "3 Reyes", gestureHint: "Morder labio lateral" },
  { code: "DOS_ASES", label: "2 Pitos", gestureHint: "Sacar punta de lengua" },
  { code: "TRES_ASES", label: "3 Pitos", gestureHint: "Sacar lengua al lado" },
  { code: "DUPLES", label: "Duples", gestureHint: "Elevar ambas cejas" },
  { code: "MEDIAS", label: "Medias", gestureHint: "Torcer boca a un lado" },
  { code: "TREINTA_Y_UNA", label: "31 (La Una)", gestureHint: "Guiñar un ojo" },
  { code: "TREINTA_PUNTO", label: "30 al Punto", gestureHint: "Alzar hombros" },
  { code: "CIEGO", label: "Ciego (Sin nada)", gestureHint: "Cerrar ambos ojos" },
];

export function formatSignalLabel(code: SignalCode): string {
  return SIGNAL_CATALOG.find((item) => item.code === code)?.label ?? code;
}
