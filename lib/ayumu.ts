import type { MaskMode } from "./engine";
import { between, mulberry32, weightedIndex } from "./rng";

export interface AyumuTap {
  value: number;
  delayMs: number; // delay before this tap (first is measured from mask onset)
  correct: boolean;
}

export interface AyumuSim {
  correct: boolean;
  taps: AyumuTap[];
  totalMs: number; // mask onset -> final tap
  failedNeed?: number; // the value he should have tapped
  wrongValue?: number; // the value he tapped instead
}

/**
 * Accuracy calibrated to Inoue & Matsuzawa (2007): Ayumu held ~80% on 5 numerals
 * across all exposures (~79% even at 210 ms) and did slightly better in the
 * masking ("hide on tap") task. Counts other than 5 are our extrapolation —
 * the About screen says so.
 */
const BASE_ACCURACY: Record<number, number> = {
  3: 0.93,
  4: 0.88,
  5: 0.8,
  6: 0.75,
  7: 0.7,
  8: 0.63,
  9: 0.56,
};

export function ayumuAccuracy(digits: number, mode: MaskMode): number {
  const clamped = Math.min(Math.max(digits, 3), 9);
  let acc = BASE_ACCURACY[clamped];
  if (mode.kind === "onFirstTap") acc += 0.05;
  else if (mode.exposureMs < 210) acc -= 0.04; // past the studied range
  return Math.min(acc, 0.97);
}

/**
 * Deterministic per seed: the same board always produces the same Ayumu run,
 * so the head-to-head on the replay screen is honest. The seed is xor-folded so
 * his outcome doesn't correlate with the board layout stream.
 */
export function simulateAyumu(
  seed: number,
  digits: number,
  mode: MaskMode
): AyumuSim {
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const succeeds = digits < 3 || rng() < ayumuAccuracy(digits, mode);
  const delay = (i: number) =>
    i === 0 ? between(rng, 420, 700) : between(rng, 170, 330);

  const taps: AyumuTap[] = [];
  let failedNeed: number | undefined;
  let wrongValue: number | undefined;

  if (succeeds) {
    for (let i = 0; i < digits; i++) {
      taps.push({ value: i + 1, delayMs: delay(i), correct: true });
    }
  } else {
    // Errors cluster mid-sequence and are adjacent-value transpositions; he
    // essentially never misses the opening "1", and the final square can't be wrong.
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

  const totalMs = Math.round(taps.reduce((s, t) => s + t.delayMs, 0));
  return { correct: succeeds, taps, totalMs, failedNeed, wrongValue };
}
