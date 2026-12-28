import type { MaskMode } from "./engine";
import { between, mulberry32, weightedIndex } from "./rng";

export interface AyumuTap {
  value: number;
  delayMs: number; // wait before this tap
  correct: boolean;
}

export interface AyumuSim {
  correct: boolean;
  taps: AyumuTap[];
  failedNeed?: number; // the number he should have tapped
  wrongValue?: number; // the number he tapped instead
}

/*
 * What is measured and what is not.
 *
 * Measured, from Inoue & Matsuzawa (2007):
 *   - how often Ayumu got a board right (the two tables below)
 *   - how long he waited before his first touch in the masking task
 * Not in the paper, so invented here and never shown as a number on the site:
 *   - the gaps between his later touches
 *   - which square he gets wrong when he misses
 */

/** Masking task, share of boards correct. Supplement, Table S1. */
const MASKING: Record<number, number> = {
  4: 0.81,
  5: 0.81,
  6: 0.8,
  7: 0.8,
  8: 0.81,
  9: 0.81,
};

/** Limited-hold task, five numerals. Read off Figure 2, good to about 2 points. */
const LIMITED_HOLD: Record<number, number> = {
  650: 0.82,
  430: 0.81,
  210: 0.76,
};

/** Masking task, ms from the numbers appearing to his first touch. Table S1. */
const FIRST_TOUCH_MS: Record<number, number> = {
  4: 885,
  5: 778,
  6: 710,
  7: 669,
  8: 668,
  9: 672,
};

export function ayumuAccuracy(digits: number, mode: MaskMode): number {
  const measured =
    mode.kind === "onFirstTap"
      ? MASKING[digits]
      : digits === 5
        ? LIMITED_HOLD[mode.exposureMs]
        : undefined;
  if (measured === undefined) {
    // The levels only use measured conditions. Guessing here would put a
    // made-up number on the site, so fail loudly instead.
    throw new Error("No measured accuracy for this board in the paper");
  }
  return measured;
}

/**
 * Decided from the board's seed, so the same board always gives the same
 * Ayumu and his result is fixed before the player has tapped anything.
 */
export function simulateAyumu(
  seed: number,
  digits: number,
  mode: MaskMode
): AyumuSim {
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const succeeds = rng() < ayumuAccuracy(digits, mode);

  const firstDelay =
    mode.kind === "onFirstTap"
      ? FIRST_TOUCH_MS[digits] * between(rng, 0.92, 1.08)
      : between(rng, 480, 640);
  const delay = (i: number) => (i === 0 ? firstDelay : between(rng, 300, 430));

  const taps: AyumuTap[] = [];
  let failedNeed: number | undefined;
  let wrongValue: number | undefined;

  if (succeeds) {
    for (let i = 0; i < digits; i++) {
      taps.push({ value: i + 1, delayMs: delay(i), correct: true });
    }
  } else {
    // He swaps two neighbouring numbers somewhere after the first.
    const options: number[] = [];
    for (let f = 1; f <= digits - 2; f++) options.push(f);
    const weights = options.map((f) => Math.min(f, digits - 1 - f));
    const f = options[weightedIndex(rng, weights)];
    for (let i = 0; i < f; i++) {
      taps.push({ value: i + 1, delayMs: delay(i), correct: true });
    }
    failedNeed = f + 1;
    wrongValue = f + 2;
    taps.push({ value: wrongValue, delayMs: delay(f), correct: false });
  }

  return { correct: succeeds, taps, failedNeed, wrongValue };
}
