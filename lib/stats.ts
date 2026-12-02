export interface TrialRecord {
  rungIndex: number;
  digits: number;
  /** null = "hide on tap" (masking) mode */
  exposureMs: number | null;
  youCorrect: boolean;
  ayumuCorrect: boolean;
  /** mask onset -> your final tap; null if the trial ended before any post-mask tap */
  youTotalMs: number | null;
  youInterTapMs: number | null;
  ayumuTotalMs: number;
}

/** Approximate values read from Inoue & Matsuzawa (2007) — 5 numerals, limited-hold. */
export const STUDY = {
  citationShort: "Inoue & Matsuzawa (2007), Current Biology",
  doiUrl: "https://doi.org/10.1016/j.cub.2007.10.027",
  human: [
    { ms: 650, acc: 0.8 },
    { ms: 430, acc: 0.61 },
    { ms: 210, acc: 0.4 },
  ],
  ayumu: [
    { ms: 650, acc: 0.81 },
    { ms: 430, acc: 0.8 },
    { ms: 210, acc: 0.79 },
  ],
  ayumuInterTapMs: 250,
};

export interface ExposureBin {
  ms: number;
  youAcc: number;
  ayumuAcc: number;
  n: number;
}

export function binByExposure(history: TrialRecord[]): ExposureBin[] {
  const bins = new Map<number, { you: number; ayumu: number; n: number }>();
  for (const t of history) {
    if (t.exposureMs === null) continue;
    const bin = bins.get(t.exposureMs) ?? { you: 0, ayumu: 0, n: 0 };
    bin.n += 1;
    if (t.youCorrect) bin.you += 1;
    if (t.ayumuCorrect) bin.ayumu += 1;
    bins.set(t.exposureMs, bin);
  }
  return [...bins.entries()]
    .map(([ms, b]) => ({ ms, youAcc: b.you / b.n, ayumuAcc: b.ayumu / b.n, n: b.n }))
    .sort((a, b) => b.ms - a.ms);
}

export function maskingSummary(history: TrialRecord[]) {
  const trials = history.filter((t) => t.exposureMs === null);
  if (trials.length === 0) return null;
  return {
    n: trials.length,
    you: trials.filter((t) => t.youCorrect).length,
    ayumu: trials.filter((t) => t.ayumuCorrect).length,
  };
}

export function avgInterTapMs(history: TrialRecord[]): number | null {
  const vals = history
    .map((t) => t.youInterTapMs)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  if (vals.length === 0) return null;
  return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
}

export function tally(history: TrialRecord[]) {
  return {
    you: history.filter((t) => t.youCorrect).length,
    ayumu: history.filter((t) => t.ayumuCorrect).length,
    total: history.length,
  };
}
