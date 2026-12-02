"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { generateBoard, type Board } from "@/lib/board";
import { rungAt, STARTING_LIVES, type Rung } from "@/lib/engine";
import { simulateAyumu, type AyumuSim } from "@/lib/ayumu";
import { tally, type TrialRecord } from "@/lib/stats";
import { loadPersisted, savePersisted, type RunSummary } from "@/lib/storage";
import { sfx } from "@/lib/sfx";

export interface Trial {
  id: number;
  board: Board;
  rung: Rung;
  ayumu: AyumuSim;
}

export type Phase =
  | "boot"
  | "ready"
  | "exposure"
  | "recall"
  | "reveal"
  | "replay"
  | "verdict"
  | "results";

export interface Outcome {
  correct: boolean;
  failedNeed?: number;
  wrongTapped?: number;
  /** mask onset -> final tap */
  totalMs: number | null;
  youInterTapMs?: never;
  interTapMs: number | null;
}

export interface GameState {
  phase: Phase;
  trial: Trial | null;
  lives: number;
  cleared: number[];
  maskAt: number | null;
  tapTimes: number[];
  outcome: Outcome | null;
  /** -1 = Ayumu's digits flash, 0 = masked, k = k taps done */
  replayStep: number;
  history: TrialRecord[];
  message: string | null;
}

type Action =
  | { type: "INIT"; trial: Trial }
  | { type: "START" }
  | { type: "MASKED"; now: number }
  | { type: "TAP"; value: number; now: number }
  | { type: "SKIP_REVEAL" }
  | { type: "REPLAY_STEP"; step: number }
  | { type: "REPLAY_DONE" }
  | { type: "CONTINUE"; nextTrial: Trial | null }
  | { type: "VOID_TRIAL"; trial: Trial }
  | { type: "RETRY"; trial: Trial };

const initialState: GameState = {
  phase: "boot",
  trial: null,
  lives: STARTING_LIVES,
  cleared: [],
  maskAt: null,
  tapTimes: [],
  outcome: null,
  replayStep: -1,
  history: [],
  message: null,
};

function buildOutcome(
  maskAt: number | null,
  tapTimes: number[],
  now: number,
  correct: boolean,
  failedNeed?: number,
  wrongTapped?: number
): Outcome {
  const postMask = maskAt === null ? [] : tapTimes.filter((t) => t >= maskAt);
  const interTapMs =
    postMask.length >= 2
      ? Math.round((postMask[postMask.length - 1] - postMask[0]) / (postMask.length - 1))
      : null;
  return {
    correct,
    failedNeed,
    wrongTapped,
    totalMs: maskAt === null ? null : Math.round(now - maskAt),
    interTapMs,
  };
}

function recordOf(trial: Trial, outcome: Outcome): TrialRecord {
  return {
    rungIndex: trial.rung.index,
    digits: trial.rung.digits,
    exposureMs: trial.rung.mode.kind === "timed" ? trial.rung.mode.exposureMs : null,
    youCorrect: outcome.correct,
    ayumuCorrect: trial.ayumu.correct,
    youTotalMs: outcome.totalMs,
    youInterTapMs: outcome.interTapMs,
    ayumuTotalMs: trial.ayumu.totalMs,
  };
}

function freshTrialState(state: GameState, trial: Trial): GameState {
  return {
    ...state,
    phase: "ready",
    trial,
    cleared: [],
    tapTimes: [],
    maskAt: null,
    outcome: null,
    replayStep: -1,
  };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "INIT":
      return { ...initialState, phase: "ready", trial: action.trial };

    case "START":
      if (state.phase !== "ready" || !state.trial) return state;
      return {
        ...state,
        phase: "exposure",
        cleared: [],
        tapTimes: [],
        maskAt: null,
        outcome: null,
        replayStep: -1,
        message: null,
      };

    case "MASKED":
      if (state.phase !== "exposure") return state;
      return { ...state, phase: "recall", maskAt: action.now };

    case "TAP": {
      if ((state.phase !== "exposure" && state.phase !== "recall") || !state.trial)
        return state;
      const { value, now } = action;
      if (state.cleared.includes(value)) return state;
      const trial = state.trial;
      const need = state.cleared.length + 1;
      const tapTimes = [...state.tapTimes, now];

      if (value !== need) {
        const outcome = buildOutcome(state.maskAt, tapTimes, now, false, need, value);
        return {
          ...state,
          tapTimes,
          phase: "reveal",
          outcome,
          lives: state.lives - 1,
          history: [...state.history, recordOf(trial, outcome)],
        };
      }

      const cleared = [...state.cleared, value];
      let phase: Phase = state.phase;
      let maskAt = state.maskAt;
      if (
        state.phase === "exposure" &&
        trial.rung.mode.kind === "onFirstTap" &&
        cleared.length === 1
      ) {
        phase = "recall";
        maskAt = now;
      }
      if (cleared.length === trial.rung.digits) {
        const outcome = buildOutcome(maskAt, tapTimes, now, true);
        return {
          ...state,
          cleared,
          tapTimes,
          maskAt,
          phase: "reveal",
          outcome,
          history: [...state.history, recordOf(trial, outcome)],
        };
      }
      return { ...state, phase, maskAt, cleared, tapTimes };
    }

    case "SKIP_REVEAL":
      if (state.phase !== "reveal") return state;
      return { ...state, phase: "replay", replayStep: -1 };

    case "REPLAY_STEP":
      if (state.phase !== "replay") return state;
      return { ...state, replayStep: action.step };

    case "REPLAY_DONE":
      if (state.phase !== "replay") return state;
      return {
        ...state,
        phase: "verdict",
        replayStep: state.trial ? state.trial.ayumu.taps.length : 0,
      };

    case "CONTINUE": {
      if (state.phase !== "verdict") return state;
      if (action.nextTrial === null) return { ...state, phase: "results" };
      const climbed =
        state.outcome?.correct &&
        action.nextTrial.rung.index > (state.trial?.rung.index ?? 0);
      return {
        ...freshTrialState(state, action.nextTrial),
        message: climbed ? `RUNG UP — ${action.nextTrial.rung.label}` : null,
      };
    }

    case "VOID_TRIAL":
      if (state.phase !== "exposure" && state.phase !== "recall") return state;
      return {
        ...freshTrialState(state, action.trial),
        message: "TRIAL VOIDED — KEEP THE TAB IN VIEW",
      };

    case "RETRY":
      return { ...initialState, phase: "ready", trial: action.trial };
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const idRef = useRef(0);
  const prevPhaseRef = useRef<Phase>("boot");
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState({ rungIndex: -1, label: "" });
  const [newBest, setNewBest] = useState(false);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [overlay, setOverlay] = useState<"none" | "intro" | "about">("none");

  const makeTrial = useCallback((rungIndex: number): Trial => {
    const portrait =
      typeof window !== "undefined" && window.innerHeight > window.innerWidth;
    const [cols, rows] = portrait ? [5, 8] : [8, 5];
    idRef.current += 1;
    const seed =
      (Date.now() ^
        Math.imul(idRef.current, 0x85ebca6b) ^
        Math.floor(Math.random() * 0xffffffff)) >>>
      0;
    const rung = rungAt(rungIndex);
    return {
      id: idRef.current,
      board: generateBoard(seed, rung.digits, cols, rows),
      rung,
      ayumu: simulateAyumu(seed, rung.digits, rung.mode),
    };
  }, []);

  // Boot: restore prefs, first-visit intro, first trial.
  useEffect(() => {
    const p = loadPersisted();
    setMuted(p.muted);
    sfx.setMuted(p.muted);
    setBest({ rungIndex: p.bestRungIndex, label: p.bestRungLabel });
    setRuns(p.runs);
    setOverlay("intro");
    dispatch({ type: "INIT", trial: makeTrial(0) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Timed exposure: rAF-based so the mask lands on the first frame past the
  // deadline; double-rAF anchors t0 to the frame where the digits actually paint.
  useEffect(() => {
    if (
      state.phase !== "exposure" ||
      !state.trial ||
      state.trial.rung.mode.kind !== "timed"
    )
      return;
    const ms = state.trial.rung.mode.exposureMs;
    let raf = 0;
    let t0: number | null = null;
    const loop = (t: number) => {
      if (t0 === null) t0 = t;
      if (t - t0 >= ms) {
        dispatch({ type: "MASKED", now: performance.now() });
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  }, [state.phase, state.trial]);

  // Reveal auto-advances into the replay.
  useEffect(() => {
    if (state.phase !== "reveal") return;
    const t = setTimeout(
      () => dispatch({ type: "SKIP_REVEAL" }),
      state.outcome?.correct ? 800 : 1600
    );
    return () => clearTimeout(t);
  }, [state.phase, state.outcome]);

  // Ayumu's replay of the same board.
  useEffect(() => {
    if (state.phase !== "replay" || !state.trial) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dispatch({ type: "REPLAY_DONE" });
      return;
    }
    const sim = state.trial.ayumu;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let t = 550; // his digits flash briefly so the viewer re-anchors
    timers.push(setTimeout(() => dispatch({ type: "REPLAY_STEP", step: 0 }), t));
    t += 240;
    sim.taps.forEach((tap, i) => {
      t += tap.delayMs;
      timers.push(
        setTimeout(() => {
          dispatch({ type: "REPLAY_STEP", step: i + 1 });
          if (tap.correct) sfx.ayumuTap();
          else sfx.fail();
          if (i === sim.taps.length - 1 && sim.correct) sfx.success();
        }, t)
      );
    });
    timers.push(setTimeout(() => dispatch({ type: "REPLAY_DONE" }), t + 750));
    return () => timers.forEach(clearTimeout);
  }, [state.phase, state.trial]);

  // Phase-transition side effects: outcome sounds, run persistence.
  useEffect(() => {
    const prev = prevPhaseRef.current;
    if (prev === state.phase) return;
    prevPhaseRef.current = state.phase;

    if (state.phase === "reveal") {
      if (state.outcome?.correct) sfx.success();
      else {
        sfx.fail();
        try {
          navigator.vibrate?.(80);
        } catch {
          // no haptics — fine
        }
      }
    }

    if (state.phase === "results" && state.trial) {
      const reached = state.trial.rung;
      const t = tally(state.history);
      const p = loadPersisted();
      const isBest = reached.index > p.bestRungIndex;
      setNewBest(isBest);
      const next = savePersisted({
        runs: [
          {
            at: Date.now(),
            rungIndex: reached.index,
            rungLabel: reached.label,
            you: t.you,
            ayumu: t.ayumu,
            trials: t.total,
          },
          ...p.runs,
        ].slice(0, 30),
        bestRungIndex: isBest ? reached.index : p.bestRungIndex,
        bestRungLabel: isBest ? reached.label : p.bestRungLabel,
      });
      setBest({ rungIndex: next.bestRungIndex, label: next.bestRungLabel });
      setRuns(next.runs);
    }
  }, [state.phase, state.outcome, state.history, state.trial]);

  // A hidden tab mid-trial voids the trial (no life lost) — timing is unfair otherwise.
  useEffect(() => {
    const onVis = () => {
      if (
        document.hidden &&
        (state.phase === "exposure" || state.phase === "recall") &&
        state.trial
      ) {
        dispatch({ type: "VOID_TRIAL", trial: makeTrial(state.trial.rung.index) });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [state.phase, state.trial, makeTrial]);

  const startTrial = useCallback(() => {
    if (state.phase !== "ready") return;
    sfx.unlock();
    sfx.tap();
    dispatch({ type: "START" });
  }, [state.phase]);

  const tapCell = useCallback(
    (value: number) => {
      if (state.phase !== "exposure" && state.phase !== "recall") return;
      sfx.tap();
      dispatch({ type: "TAP", value, now: performance.now() });
    },
    [state.phase]
  );

  const advance = useCallback(() => {
    if (state.phase === "reveal") dispatch({ type: "SKIP_REVEAL" });
    else if (state.phase === "replay") dispatch({ type: "REPLAY_DONE" });
    else if (state.phase === "verdict" && state.trial) {
      dispatch({
        type: "CONTINUE",
        nextTrial:
          state.lives <= 0
            ? null
            : makeTrial(state.trial.rung.index + (state.outcome?.correct ? 1 : 0)),
      });
    }
  }, [state.phase, state.trial, state.lives, state.outcome, makeTrial]);

  const retry = useCallback(() => {
    setNewBest(false);
    dispatch({ type: "RETRY", trial: makeTrial(0) });
  }, [makeTrial]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      sfx.setMuted(next);
      savePersisted({ muted: next });
      return next;
    });
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay("none");
    sfx.unlock();
  }, []);

  const openAbout = useCallback(() => setOverlay("about"), []);

  const scores = useMemo(() => tally(state.history), [state.history]);

  return {
    state,
    scores,
    best,
    newBest,
    runs,
    muted,
    overlay,
    startTrial,
    tapCell,
    advance,
    retry,
    toggleMute,
    closeOverlay,
    openAbout,
  };
}
