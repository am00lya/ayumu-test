export type MaskMode =
  | { kind: "onFirstTap" } // the paper's masking task: numbers stay until the first is touched
  | { kind: "timed"; exposureMs: number }; // the limited-hold task: numbers hide on their own

export interface Rung {
  index: number;
  digits: number;
  mode: MaskMode;
}

/** You and Ayumu each get this many. The game ends when either runs out. */
export const STRIKES = 3;

const tap: MaskMode = { kind: "onFirstTap" };
const timed = (exposureMs: number): MaskMode => ({ kind: "timed", exposureMs });

/**
 * Every level is a condition Inoue & Matsuzawa (2007) measured Ayumu on, so the
 * simulated Ayumu never needs a number the paper doesn't give.
 * Masking task: 4 to 9 numerals (supplement, Table S1).
 * Limited-hold task: 5 numerals at 650, 430 and 210 ms (Figure 2).
 */
const LADDER: Array<Omit<Rung, "index">> = [
  { digits: 4, mode: tap },
  { digits: 5, mode: tap },
  { digits: 5, mode: timed(650) },
  { digits: 5, mode: timed(430) },
  { digits: 5, mode: timed(210) },
  { digits: 6, mode: tap },
  { digits: 7, mode: tap },
  { digits: 8, mode: tap },
  { digits: 9, mode: tap },
];

export const LAST_RUNG = LADDER.length - 1;

/** Past the last level the game stays on it. */
export function rungAt(index: number): Rung {
  const i = Math.min(Math.max(index, 0), LAST_RUNG);
  return { index: i, ...LADDER[i] };
}

/** 650 -> "0.65" */
export function seconds(ms: number): string {
  return (ms / 1000).toFixed(2);
}
