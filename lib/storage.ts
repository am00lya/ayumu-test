export interface RunSummary {
  at: number;
  rungIndex: number;
  rungLabel: string;
  you: number;
  ayumu: number;
  trials: number;
}

export interface Persisted {
  bestRungIndex: number; // -1 = no completed run yet
  bestRungLabel: string;
  runs: RunSummary[];
  muted: boolean;
}

const KEY = "ayumu-test-v1";

const DEFAULTS: Persisted = {
  bestRungIndex: -1,
  bestRungLabel: "",
  runs: [],
  muted: false,
};

export function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Persisted>) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePersisted(patch: Partial<Persisted>): Persisted {
  const next = { ...loadPersisted(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable (private mode etc.) — play on without persistence
  }
  return next;
}
