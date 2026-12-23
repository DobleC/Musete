/**
 * Grid specification for the 48 Spanish deck cards + 1 reverso (top-right corner).
 */
export const SUITS = [
  { id: "oros", label: "Oros", y: 0.5 },
  { id: "copas", label: "Copas", y: 329.5 },
  { id: "espadas", label: "Espadas", y: 658.5 },
  { id: "bastos", label: "Bastos", y: 987.5 },
];

export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const COL_X = [
  0.5, 222.5, 444.5, 666.5, 888.5, 1110.5, 1332.5, 1554.5, 1776.5, 1998.5,
  2220.5, 2442.5,
];

export function buildGridSpec() {
  const specs = [];
  for (const suit of SUITS) {
    for (let colIdx = 0; colIdx < VALUES.length; colIdx++) {
      const val = VALUES[colIdx];
      const x = COL_X[colIdx];
      specs.push({
        name: `${suit.id}_${val}`,
        suit: suit.id,
        value: val,
        x,
        y: suit.y,
        w: 207,
        h: 318,
      });
    }
  }
  specs.push({
    name: "reverso",
    suit: "reverso",
    value: 0,
    x: 2664.14,
    y: 0.85,
    w: 207,
    h: 318,
  });
  return specs;
}
