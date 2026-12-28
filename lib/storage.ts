export interface Persisted {
  bestRungIndex: number; // -1 until a run has finished
  muted: boolean;
}

// v2: the levels changed, so a best saved against the old ones would be mislabelled
const KEY = "chimp-memory-v2";

const DEFAULTS: Persisted = {
  bestRungIndex: -1,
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
    // storage is unavailable (private mode and so on), so play on without it
  }
  return next;
}
