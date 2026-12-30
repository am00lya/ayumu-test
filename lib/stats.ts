import { STRIKES } from "./engine";

export interface TrialRecord {
  rungIndex: number;
  digits: number;
  /** null on boards that hide when you tap 1 */
  exposureMs: number | null;
  youCorrect: boolean;
  ayumuCorrect: boolean;
}

/**
 * Limited-hold task, five numerals, from Figure 2 of Inoue & Matsuzawa (2007).
 * The paper prints no numbers for these points, so they are read off the
 * graph and good to about 2 points. "people" is the mean of nine students.
 */
export const STUDY = {
  doiUrl: "https://doi.org/10.1016/j.cub.2007.10.027",
  ayumu: [
    { ms: 650, acc: 0.82 },
    { ms: 430, acc: 0.81 },
    { ms: 210, acc: 0.76 },
  ],
  people: [
    { ms: 650, acc: 0.79 },
    { ms: 430, acc: 0.65 },
    { ms: 210, acc: 0.37 },
  ],
};

export interface ExposureBin {
  ms: number;
  right: number;
  n: number;
}

/** The player's timed boards, grouped by how long the numbers showed. */
export function binByExposure(history: TrialRecord[]): ExposureBin[] {
  const bins = new Map<number, ExposureBin>();
  for (const t of history) {
    if (t.exposureMs === null) continue;
    const bin = bins.get(t.exposureMs) ?? { ms: t.exposureMs, right: 0, n: 0 };
    bin.n += 1;
    if (t.youCorrect) bin.right += 1;
    bins.set(t.exposureMs, bin);
  }
  return [...bins.values()].sort((a, b) => b.ms - a.ms);
}

export function tally(history: TrialRecord[]) {
  return {
    you: history.filter((t) => t.youCorrect).length,
    ayumu: history.filter((t) => t.ayumuCorrect).length,
    total: history.length,
  };
}

/**
 * Strikes each player has left. Ayumu plays a board after you do, so until he
 * has finished it his result stays out of the count.
 */
export function strikesLeft(history: TrialRecord[], ayumuPlayed: boolean) {
  const his = ayumuPlayed ? history : history.slice(0, -1);
  return {
    you: STRIKES - history.filter((t) => !t.youCorrect).length,
    ayumu: STRIKES - his.filter((t) => !t.ayumuCorrect).length,
  };
}
