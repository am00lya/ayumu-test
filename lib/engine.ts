export type MaskMode =
  | { kind: "onFirstTap" } // digits stay visible until you tap 1, then the rest mask (the famous clip)
  | { kind: "timed"; exposureMs: number }; // digits mask on their own after a fixed exposure (limited-hold task)

export interface Rung {
  index: number;
  digits: number;
  mode: MaskMode;
  label: string;
}

export const STARTING_LIVES = 3;

/** The rung where the game reaches Ayumu's signature study condition: 5 digits at 210 ms. */
export const AYUMU_SIGNATURE_RUNG = 6;

const FIXED: Array<{ digits: number; mode: MaskMode }> = [
  { digits: 3, mode: { kind: "onFirstTap" } },
  { digits: 4, mode: { kind: "onFirstTap" } },
  { digits: 4, mode: { kind: "timed", exposureMs: 1000 } },
  { digits: 5, mode: { kind: "onFirstTap" } },
  { digits: 5, mode: { kind: "timed", exposureMs: 650 } },
  { digits: 5, mode: { kind: "timed", exposureMs: 430 } },
  { digits: 5, mode: { kind: "timed", exposureMs: 210 } },
];

const EXPOSURES = [650, 430, 210];

export function labelFor(digits: number, mode: MaskMode): string {
  return `${digits} DIGITS · ${
    mode.kind === "onFirstTap" ? "HIDE ON TAP" : `${mode.exposureMs} MS`
  }`;
}

/**
 * The difficulty ladder. Rungs 0–6 ease in and end at the study's 650/430/210 ms
 * conditions with 5 digits; past that, digit count climbs to 9 through the same
 * exposures, and beyond rung 18 the exposure shrinks below anything Ayumu was tested at.
 */
export function rungAt(index: number): Rung {
  let digits: number;
  let mode: MaskMode;
  if (index < FIXED.length) {
    ({ digits, mode } = FIXED[index]);
  } else {
    const block = index - FIXED.length;
    const d = 6 + Math.floor(block / 3);
    if (d <= 9) {
      digits = d;
      mode = { kind: "timed", exposureMs: EXPOSURES[block % 3] };
    } else {
      digits = 9;
      mode = { kind: "timed", exposureMs: Math.max(210 - 40 * (block - 11), 80) };
    }
  }
  return { index, digits, mode, label: labelFor(digits, mode) };
}
