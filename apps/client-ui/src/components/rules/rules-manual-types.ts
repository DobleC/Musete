export interface RulesManualCardExample {
  readonly cardId: string;
  readonly caption: string;
}

export interface RulesManualSignalRow {
  readonly name: string;
  readonly meaning: string;
  readonly gesture: string;
}

export interface RulesCastizoGlossaryEntry {
  readonly term: string;
  readonly composition: string;
  readonly meaning: string;
}

export interface RulesManualSection {
  readonly heading: string;
  readonly body: string;
  readonly bullets?: readonly string[];
}

export interface RulesManualChapter {
  readonly id: string;
  readonly shortTitle: string;
  readonly title: string;
  readonly lead: string;
  readonly exampleCards?: readonly RulesManualCardExample[];
  readonly sections: readonly RulesManualSection[];
  readonly signalsTable?: readonly RulesManualSignalRow[];
  readonly glossaryTable?: readonly RulesCastizoGlossaryEntry[];
  readonly callout?: string;
}
