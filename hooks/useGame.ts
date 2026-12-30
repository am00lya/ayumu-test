"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { generateBoard, type Board } from "@/lib/board";
import { rungAt, type Rung } from "@/lib/engine";
import { simulateAyumu, type AyumuSim } from "@/lib/ayumu";
import { strikesLeft, type TrialRecord } from "@/lib/stats";
import { loadPersisted, savePersisted } from "@/lib/storage";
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
}

/** Steps of Ayumu's replay before his first tap. After that, the step is how many taps he has made. */
export const REPLAY_BLANK = -2;
export const REPLAY_NUMBERS = -1;
export const REPLAY_MASKED = 0;

export interface GameState {
  phase: Phase;
  trial: Trial | null;
  cleared: number[];
  outcome: Outcome | null;
  replayStep: number;
  history: TrialRecord[];
  /** the last board was thrown out because the tab was hidden */
  voided: boolean;
}

type Action =
  | { type: "INIT"; trial: Trial }
  | { type: "START" }
  | { type: "MASKED" }
  | { type: "TAP"; value: number }
  | { type: "SKIP_REVEAL" }
  | { type: "REPLAY_STEP"; step: number }
  | { type: "REPLAY_DONE" }
  | { type: "NEXT"; nextTrial: Trial | null }
  | { type: "VOID_TRIAL"; trial: Trial }
  | { type: "RETRY"; trial: Trial };

const initialState: GameState = {
  phase: "boot",
  trial: null,
  cleared: [],
  outcome: null,
  replayStep: REPLAY_BLANK,
  history: [],
  voided: false,
};

function recordOf(trial: Trial, outcome: Outcome): TrialRecord {
  return {
    rungIndex: trial.rung.index,
    digits: trial.rung.digits,
    exposureMs: trial.rung.mode.kind === "timed" ? trial.rung.mode.exposureMs : null,
    youCorrect: outcome.correct,
    ayumuCorrect: trial.ayumu.correct,
  };
}

function freshBoard(state: GameState, trial: Trial, voided: boolean): GameState {
  return {
    ...state,
    phase: "ready",
    trial,
    cleared: [],
    outcome: null,
    replayStep: REPLAY_BLANK,
    voided,
  };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "INIT":
      return { ...initialState, phase: "ready", trial: action.trial };

    case "START":
      if (state.phase !== "ready" || !state.trial) return state;
      return { ...state, phase: "exposure", cleared: [], outcome: null, voided: false };

    case "MASKED":
      if (state.phase !== "exposure") return state;
      return { ...state, phase: "recall" };

    case "TAP": {
      if ((state.phase !== "exposure" && state.phase !== "recall") || !state.trial)
        return state;
      const { value } = action;
      if (state.cleared.includes(value)) return state;
      const trial = state.trial;
      const need = state.cleared.length + 1;

      if (value !== need) {
        const outcome: Outcome = { correct: false, failedNeed: need, wrongTapped: value };
        return {
          ...state,
          phase: "reveal",
          outcome,
          history: [...state.history, recordOf(trial, outcome)],
        };
      }

      const cleared = [...state.cleared, value];
      if (cleared.length === trial.rung.digits) {
        const outcome: Outcome = { correct: true };
        return {
          ...state,
          cleared,
          phase: "reveal",
          outcome,
          history: [...state.history, recordOf(trial, outcome)],
        };
      }
      // on a tap-to-hide board the first right tap is what hides the rest
      const hides =
        state.phase === "exposure" && trial.rung.mode.kind === "onFirstTap";
      return { ...state, cleared, phase: hides ? "recall" : state.phase };
    }

    case "SKIP_REVEAL":
      if (state.phase !== "reveal") return state;
      return { ...state, phase: "replay", replayStep: REPLAY_BLANK };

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

    case "NEXT":
      if (state.phase !== "verdict") return state;
      if (action.nextTrial === null) return { ...state, phase: "results" };
      return freshBoard(state, action.nextTrial, false);

    case "VOID_TRIAL":
      if (state.phase !== "exposure" && state.phase !== "recall") return state;
      return freshBoard(state, action.trial, true);

    case "RETRY":
      return { ...initialState, phase: "ready", trial: action.trial };
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const idRef = useRef(0);
  const prevPhaseRef = useRef<Phase>("boot");
  const [muted, setMuted] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [overlay, setOverlay] = useState<"none" | "intro" | "about">("none");

  const makeTrial = useCallback((rungIndex: number): Trial => {
    // 8 by 5 like the lab's screen; phones get 5 by 6 so squares stay thumb-sized
    const phone = window.matchMedia("(max-width: 599px)").matches;
    const [cols, rows] = phone ? [5, 6] : [8, 5];
    idRef.current += 1;
    const seed =
      (Date.now() ^
        Math.imul(idRef.current, 0x85ebca6b) ^
        Math.floor(Math.random() * 0xffffffff)) >>>
      0;
    const rung = rungAt(rungIndex);
    return {
      id: idRef.current,
      board: generateBoard(seed, rung.digits, cols, rows, rung.mode.kind === "timed"),
      rung,
      ayumu: simulateAyumu(seed, rung.digits, rung.mode),
    };
  }, []);

  // Boot: saved settings, the opening pop-up, the first board.
  useEffect(() => {
    const p = loadPersisted();
    setMuted(p.muted);
    sfx.setMuted(p.muted);
    setOverlay("intro");
    dispatch({ type: "INIT", trial: makeTrial(0) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Timed boards: counted in animation frames so the squares land on the first
  // frame past the deadline. The second frame is when the numbers really paint.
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
        dispatch({ type: "MASKED" });
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(loop);
    });
    // Safety net: if the browser stops drawing frames (a covered window, a
    // stalled tab), a plain timer still hides the numbers. It is set a few
    // frames late so the frame count above wins whenever frames are running.
    const fallback = setTimeout(() => dispatch({ type: "MASKED" }), ms + 60);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(fallback);
    };
  }, [state.phase, state.trial]);

  // The player's result stays up for a moment, then Ayumu's turn starts.
  useEffect(() => {
    if (state.phase !== "reveal") return;
    const t = setTimeout(
      () => dispatch({ type: "SKIP_REVEAL" }),
      state.outcome?.correct ? 900 : 1800
    );
    return () => clearTimeout(t);
  }, [state.phase, state.outcome]);

  // Ayumu's turn on the same board, under the same conditions the player had.
  useEffect(() => {
    if (state.phase !== "replay" || !state.trial) return;
    const { ayumu, rung } = state.trial;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms));

    let t = 500; // an empty screen first, so it reads as a new turn
    at(t, () => dispatch({ type: "REPLAY_STEP", step: REPLAY_NUMBERS }));
    if (rung.mode.kind === "timed") {
      t += rung.mode.exposureMs;
      at(t, () => dispatch({ type: "REPLAY_STEP", step: REPLAY_MASKED }));
    }
    ayumu.taps.forEach((tap, i) => {
      t += tap.delayMs;
      at(t, () => {
        dispatch({ type: "REPLAY_STEP", step: i + 1 });
        if (tap.correct) sfx.ayumuTap();
        else sfx.fail();
        if (i === ayumu.taps.length - 1 && ayumu.correct) sfx.success();
      });
    });
    at(t + 900, () => dispatch({ type: "REPLAY_DONE" }));
    return () => timers.forEach(clearTimeout);
  }, [state.phase, state.trial]);

  // Things that happen once when a phase begins: the result sound, saving a best.
  useEffect(() => {
    const prev = prevPhaseRef.current;
    if (prev === state.phase) return;
    prevPhaseRef.current = state.phase;

    if (state.phase === "reveal") {
      if (state.outcome?.correct) sfx.success();
      else sfx.fail();
    }

    if (state.phase === "results" && state.trial) {
      const reached = state.trial.rung.index;
      const saved = loadPersisted().bestRungIndex;
      const isBest = reached > saved;
      setNewBest(isBest);
      if (isBest) savePersisted({ bestRungIndex: reached });
    }
  }, [state.phase, state.outcome, state.trial]);

  // A hidden tab in the middle of a board throws that board out. No miss is counted.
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
      dispatch({ type: "TAP", value });
    },
    [state.phase]
  );

  /** Clicking the screen skips ahead to Ayumu's result. */
  const skip = useCallback(() => {
    if (state.phase === "reveal") dispatch({ type: "SKIP_REVEAL" });
    else if (state.phase === "replay") dispatch({ type: "REPLAY_DONE" });
  }, [state.phase]);

  const strikes = useMemo(
    () => strikesLeft(state.history, state.phase !== "reveal" && state.phase !== "replay"),
    [state.history, state.phase]
  );
  const gameOver = strikes.you <= 0 || strikes.ayumu <= 0;

  const next = useCallback(() => {
    if (state.phase !== "verdict" || !state.trial) return;
    dispatch({
      type: "NEXT",
      nextTrial:
        gameOver
          ? null
          : makeTrial(state.trial.rung.index + (state.outcome?.correct ? 1 : 0)),
    });
  }, [state.phase, state.trial, gameOver, state.outcome, makeTrial]);

  const retry = useCallback(() => {
    setNewBest(false);
    dispatch({ type: "RETRY", trial: makeTrial(0) });
  }, [makeTrial]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const nextMuted = !m;
      sfx.setMuted(nextMuted);
      savePersisted({ muted: nextMuted });
      return nextMuted;
    });
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay("none");
    sfx.unlock();
  }, []);

  const openAbout = useCallback(() => setOverlay("about"), []);

  return {
    state,
    strikes,
    gameOver,
    newBest,
    muted,
    overlay,
    startTrial,
    tapCell,
    skip,
    next,
    retry,
    toggleMute,
    closeOverlay,
    openAbout,
  };
}
