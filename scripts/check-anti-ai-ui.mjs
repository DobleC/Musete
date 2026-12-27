#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const strictAllFiles = process.argv.includes("--strict");

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const EXTERNAL_FONT_REGEX = /fonts\.googleapis\.com|fonts\.gstatic\.com/i;

const BANNED_SLOP_PATTERNS = [
  {
    id: "tailwind-indigo-violet-purple",
    regex: /\b(?:bg|text|border|ring|from|to|via)-(?:indigo|violet|purple)-\d{2,3}\b/,
    reason: "Prohibidos los tonos SaaS indigo/violet/purple (usa tokens wood/felt/brass/terracota/copper)",
  },
  {
    id: "tailwind-sky-cyan",
    regex: /\b(?:bg|text|border|ring)-(?:sky|cyan)-\d{2,3}\b/,
    reason: "Prohibidos los tonos sky/cyan para Pareja B (usa copper-300)",
  },
  {
    id: "tailwind-emerald-950",
    regex: /\b(?:bg|text|border)-emerald-950\b/,
    reason: "Prohibido emerald-950 de plantilla (usa felt-800 / felt-900 / wood-950)",
  },
  {
    id: "transition-all",
    regex: /\btransition-all\b|transition\s*:\s*all\b/,
    reason: "Prohibido transition-all (declara propiedades explícitas)",
  },
  {
    id: "lucide-slop-icons",
    regex: /\b(?:Sparkles|Flame|ShieldAlert|Award)\b/,
    reason: "Prohibidos los iconos SaaS genéricos de Lucide (usa MusIcons.tsx)",
  },
  {
    id: "terminology-8-reyes-y-8-pitos",
    regex: /8 Reyes y 8 Pitos/i,
    reason: "Usa la etiqueta simplificada '8 Reyes' en lugar de '8 Reyes y 8 Pitos'",
  },
  {
    id: "terminology-pitos-ases",
    regex: /Pitos\s*\(Ases\)|\bAses\b/i,
    reason: "Prohibido llamar 'Ases' a los Pitos (usa siempre 'Pito' / 'Pitos')",
  },
  {
    id: "terminology-as-de-oros",
    regex: /\bAs de (?:Oros|Copas|Espadas|Bastos)\b/i,
    reason: "Prohibido 'As de Oros/Copas/Espadas/Bastos' (usa 'Pito de ...')",
  },
  {
    id: "terminology-la-casa",
    regex: /La casa\s*·|jugadores de la casa|Jugador de la casa/i,
    reason: "Usa terminología unificada 'CPU' / 'CPUs' en lugar de 'La casa ·'",
  },
  {
    id: "terminology-adentro",
    regex: /\bAdentro\b/i,
    reason: "Prohibido 'Adentro' (usa 'Fuera' / '¡Fuera!')",
  },
  {
    id: "terminology-mus-corrido-inicial",
    regex: /Mus corrido inicial/i,
    reason: "Prohibido 'Mus corrido inicial' (usa 'Mus corrido y sin señas')",
  },
  {
    id: "coin-multiplier-text",
    regex: /\b(?:[15]\s*[x×]\s*\d+|\d+\s*[x×]\s*[15])\b/i,
    reason: "Prohibido texto multiplicador de monedas (5×N / 1×N); repite monedillas físicas SVG",
  },
];

// Archivos que ya han sido migrados y se validan en modo estricto desde Fase UI-1 / UI-2
const STRICT_MIGRATED_PATHS = new Set([
  path.normalize("apps/client-ui/index.html"),
  path.normalize("apps/client-ui/src/App.tsx"),
  path.normalize("apps/client-ui/src/styles.css"),
  path.normalize("apps/client-ui/src/components/icons/MusIcons.tsx"),
  path.normalize("apps/client-ui/src/components/icons/LobbySeatIcons.tsx"),
  path.normalize("apps/client-ui/src/components/icons/CoinIcons.tsx"),
  path.normalize("apps/client-ui/src/components/ui/SurfacePrimitives.tsx"),
  path.normalize("apps/client-ui/src/components/home/HomeHeaderMasthead.tsx"),
  path.normalize("apps/client-ui/src/components/home/SavedMatchBanner.tsx"),
  path.normalize("apps/client-ui/src/components/HomeScreen.tsx"),
  path.normalize("apps/client-ui/src/components/QrGuestStatusScreen.tsx"),
  path.normalize("apps/client-ui/src/components/JoinRoomPanel.tsx"),
  path.normalize("apps/client-ui/src/components/LobbyScreen.tsx"),
  path.normalize("apps/client-ui/src/components/lobby/useSeatLongPressDrag.ts"),
  path.normalize("apps/client-ui/src/components/lobby/LobbySeatCardControls.tsx"),
  path.normalize("apps/client-ui/src/components/lobby/LobbySeatCard.tsx"),
  path.normalize("apps/client-ui/src/components/QrInviteCard.tsx"),
  path.normalize("apps/client-ui/src/components/PartnerSeatsGrid.tsx"),
  path.normalize("apps/client-ui/src/components/RoomRulesForm.tsx"),
  path.normalize("apps/client-ui/src/components/OptionalCastizoRulesSection.tsx"),
  path.normalize("apps/client-ui/src/components/HotspotGuideModal.tsx"),
  path.normalize("apps/client-ui/src/components/rules/rules-manual-types.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-chapters-fundamentals.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-chapters-lances-and-bets.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-chapters-signals-and-variants.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-castizo-glossary.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-strategy-guide.ts"),
  path.normalize("apps/client-ui/src/components/rules/rules-manual-content.ts"),
  path.normalize("apps/client-ui/src/components/rules/RulesManualModal.tsx"),
  path.normalize("apps/client-ui/src/hooks/useResponsiveTable.ts"),
  path.normalize("apps/client-ui/src/store/use-ui-preferences-store.ts"),
  path.normalize("apps/client-ui/src/presentation/card-asset-preloader.ts"),
  path.normalize("apps/client-ui/src/presentation/lance-herald-descriptors.ts"),
  path.normalize("apps/client-ui/src/presentation/presentation-timing.ts"),
  path.normalize("apps/client-ui/src/presentation/table-presentation-types.ts"),
  path.normalize("apps/client-ui/src/presentation/table-declaration-beats.ts"),
  path.normalize("apps/client-ui/src/presentation/table-bet-resolution-beats.ts"),
  path.normalize("apps/client-ui/src/presentation/table-transition-beats.ts"),
  path.normalize("apps/client-ui/src/presentation/table-presentation-plan.ts"),
  path.normalize("apps/client-ui/src/presentation/useDiscardAnimations.ts"),
  path.normalize("apps/client-ui/src/presentation/useTablePresentation.ts"),
  path.normalize("apps/client-ui/src/audio/card-acoustics.ts"),
  path.normalize("apps/client-ui/src/audio/sound-effects.ts"),
  path.normalize("apps/client-ui/src/host/cpu-turn-scheduler.ts"),
  path.normalize("apps/client-ui/src/host/room-inactivity-monitor.ts"),
  path.normalize("apps/client-ui/src/host/host-bot-coordinator.ts"),
  path.normalize("apps/client-ui/src/host/host-lobby-names.ts"),
  path.normalize("apps/client-ui/src/host/host-lobby-commands.ts"),
  path.normalize("apps/client-ui/src/host/host-match-controller.ts"),
  path.normalize("apps/client-ui/src/components/GameTableScreen.tsx"),
  path.normalize("apps/client-ui/src/components/cards/SideRivalRail.tsx"),
  path.normalize("apps/client-ui/src/components/cards/TopPartnerPod.tsx"),
  path.normalize("apps/client-ui/src/components/cards/ViewerStatusStrip.tsx"),
  path.normalize("apps/client-ui/src/components/controls/BetStepper.tsx"),
  path.normalize("apps/client-ui/src/components/controls/LanceBetControls.tsx"),
  path.normalize("apps/client-ui/src/components/table/table-helpers.ts"),
  path.normalize("apps/client-ui/src/components/table/deck-choreography-anchors.ts"),
  path.normalize("apps/client-ui/src/components/table/PhysicalDeckStack.tsx"),
  path.normalize("apps/client-ui/src/components/table/DeckDealChoreographyLayer.tsx"),
  path.normalize("apps/client-ui/src/components/table/SeatVoiceBubble.tsx"),
  path.normalize("apps/client-ui/src/components/table/TableCoinCluster.tsx"),
  path.normalize("apps/client-ui/src/components/table/FloatingTableMenu.tsx"),
  path.normalize("apps/client-ui/src/components/table/TableQrInviteModal.tsx"),
  path.normalize("apps/client-ui/src/components/table/SpanishCard.tsx"),
  path.normalize("apps/client-ui/src/components/table/PlayerHandFan.tsx"),
  path.normalize("apps/client-ui/src/components/table/RivalCardBackFan.tsx"),
  path.normalize("apps/client-ui/src/components/table/TableSeatAvatar.tsx"),
  path.normalize("apps/client-ui/src/components/table/LanceTransitionPlaque.tsx"),
  path.normalize("apps/client-ui/src/components/table/TableCenterMat.tsx"),
  path.normalize("apps/client-ui/src/components/table/BettingActionBar.tsx"),
  path.normalize("apps/client-ui/src/components/table/PortraitTableLayout.tsx"),
  path.normalize("apps/client-ui/src/components/table/LandscapeTableLayout.tsx"),
  path.normalize("apps/client-ui/src/components/table/DesktopTableLayout.tsx"),
  path.normalize("apps/client-ui/src/components/table/HandShowdownModal.tsx"),
  path.normalize("apps/client-ui/src/components/table/ShowdownRevealedHandsGrid.tsx"),
  path.normalize("apps/client-ui/src/components/table/TactileSignalsDrawer.tsx"),
  path.normalize("apps/client-ui/src/components/AppErrorBoundary.tsx"),
]);

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else if (/\.(?:ts|tsx|css|html)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const filesToScan = [
  path.join(rootDir, "apps/client-ui/index.html"),
  ...walkFiles(path.join(rootDir, "apps/client-ui/src")),
];

const violations = [];

for (const fullPath of filesToScan) {
  if (!fs.existsSync(fullPath)) continue;
  const relPath = path.normalize(path.relative(rootDir, fullPath));
  const content = fs.readFileSync(fullPath, "utf8");
  const lines = content.split(/\r?\n/);

  const enforceStrictOnFile =
    strictAllFiles || STRICT_MIGRATED_PATHS.has(relPath);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    if (EMOJI_REGEX.test(line)) {
      violations.push(
        `${relPath}:${lineNum} -> Emoji Unicode detectado (Cero emojis permitidos en código/UI)`
      );
    }
    if (EXTERNAL_FONT_REGEX.test(line)) {
      violations.push(
        `${relPath}:${lineNum} -> Petición externa a Google Fonts detectada (solo .woff2 locales)`
      );
    }
    if (enforceStrictOnFile) {
      for (const rule of BANNED_SLOP_PATTERNS) {
        if (rule.regex.test(line)) {
          violations.push(`${relPath}:${lineNum} -> [${rule.id}] ${rule.reason}`);
        }
      }
    }
  });
}

if (violations.length > 0) {
  console.error("ERROR: Violaciones de Gobernanza Visual Anti-IA detectadas:");
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(
  `OK: Auditoría estática Anti-IA superada en ${filesToScan.length} archivos (${strictAllFiles ? "modo estricto global" : "modo progresivo UI-1"}).`
);
