import { CASTIZO_GLOSSARY_CHAPTER } from "./rules-castizo-glossary.js";
import { FUNDAMENTALS_CHAPTERS } from "./rules-chapters-fundamentals.js";
import { LANCES_AND_BETS_CHAPTERS } from "./rules-chapters-lances-and-bets.js";
import { SIGNALS_AND_VARIANTS_CHAPTERS } from "./rules-chapters-signals-and-variants.js";
import type {
  RulesCastizoGlossaryEntry,
  RulesManualCardExample,
  RulesManualChapter,
  RulesManualSection,
  RulesManualSignalRow,
} from "./rules-manual-types.js";
import { STRATEGY_GUIDE_CHAPTER } from "./rules-strategy-guide.js";

export type {
  RulesCastizoGlossaryEntry,
  RulesManualCardExample,
  RulesManualChapter,
  RulesManualSection,
  RulesManualSignalRow,
};

/**
 * Manual completo y progresivo del reglamento tradicional español del Mus,
 * ordenado pedagógicamente para aprender desde cero hasta el léxico castizo.
 */
export const RULES_CHAPTERS: readonly [
  RulesManualChapter,
  ...RulesManualChapter[],
] = [
  ...FUNDAMENTALS_CHAPTERS,
  ...LANCES_AND_BETS_CHAPTERS,
  ...SIGNALS_AND_VARIANTS_CHAPTERS,
  STRATEGY_GUIDE_CHAPTER,
  CASTIZO_GLOSSARY_CHAPTER,
];
