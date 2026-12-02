"use client";

import { useMemo, type CSSProperties } from "react";
import { cellOf } from "@/lib/board";
import { useGame, type GameState } from "@/hooks/useGame";
import { Board, type CellView, type GhostPos } from "./Board";
import { ConfettiBurst } from "./ConfettiBurst";
import { Hud } from "./Hud";
import { IntroOverlay } from "./IntroOverlay";
import { NumberTicker } from "./NumberTicker";
import { ResultsScreen } from "./ResultsScreen";

function cellViews(state: GameState): CellView[] {
  const trial = state.trial;
  if (!trial) return [];
  const { phase, cleared, outcome, replayStep } = state;
  const cells = trial.board.cells;
  const isCleared = (v: number) => cleared.includes(v);

  switch (phase) {
    case "boot":
    case "ready":
    case "results":
      return cells.map((c) => ({ ...c, display: "empty" as const }));

    case "exposure":
      return cells.map((c) =>
        isCleared(c.value)
          ? { ...c, display: "empty" as const }
          : { ...c, display: "digit" as const }
      );

    case "recall":
      return cells.map((c) =>
        isCleared(c.value)
          ? { ...c, display: "empty" as const }
          : { ...c, display: "mask" as const }
      );

    case "reveal": {
      if (!outcome) return cells.map((c) => ({ ...c, display: "empty" as const }));
      if (outcome.correct)
        return cells.map((c) => ({
          ...c,
          display: "digitDim" as const,
          mark: "correct" as const,
        }));
      return cells.map((c) => {
        if (isCleared(c.value))
          return { ...c, display: "digitDim" as const, mark: "correct" as const };
        if (c.value === outcome.wrongTapped)
          return { ...c, display: "digit" as const, mark: "wrong" as const };
        if (c.value === outcome.failedNeed)
          return { ...c, display: "digit" as const, mark: "needed" as const };
        return { ...c, display: "digit" as const };
      });
    }

    case "replay":
    case "verdict": {
      const sim = trial.ayumu;
      if (replayStep < 0)
        return cells.map((c) => ({ ...c, display: "digit" as const }));
      const done = sim.taps.slice(0, replayStep);
      const clearedByAyumu = new Set(
        done.filter((t) => t.correct).map((t) => t.value)
      );
      const wrongTap = done.find((t) => !t.correct);
      return cells.map((c) => {
        if (clearedByAyumu.has(c.value)) return { ...c, display: "empty" as const };
        if (wrongTap && c.value === wrongTap.value)
          return { ...c, display: "digit" as const, mark: "wrong" as const };
        if (phase === "verdict" && wrongTap && c.value === sim.failedNeed)
          return { ...c, display: "digit" as const, mark: "needed" as const };
        return { ...c, display: "mask" as const };
      });
    }
  }
}

function phaseGroup(state: GameState): "idle" | "live" | "replay" | "win" | "fail" {
  switch (state.phase) {
    case "exposure":
    case "recall":
      return "live";
    case "replay":
      return "replay";
    case "reveal":
    case "verdict":
      return state.outcome?.correct ? "win" : "fail";
    default:
      return "idle";
  }
}

function bezelStatus(state: GameState): {
  word: string;
  color: string;
  blink: boolean;
  shimmer: boolean;
} {
  switch (state.phase) {
    case "exposure":
      return { word: "MEMORIZE", color: "#f5f5f2", blink: true, shimmer: true };
    case "recall":
      return { word: "RECALL", color: "#f5f5f2", blink: true, shimmer: true };
    case "reveal":
      return state.outcome?.correct
        ? { word: "CLEAR", color: "#34d399", blink: false, shimmer: false }
        : { word: "MISS", color: "#ff5d5d", blink: false, shimmer: false };
    case "replay":
      return { word: "AYUMU", color: "#ffb224", blink: true, shimmer: true };
    case "verdict":
      return {
        word: "HEAD TO HEAD",
        color: state.outcome?.correct ? "#34d399" : "#ff5d5d",
        blink: false,
        shimmer: false,
      };
    default:
      return { word: "STANDBY", color: "rgba(255,255,255,0.6)", blink: false, shimmer: false };
  }
}

export default function GameClient() {
  const g = useGame();
  const { state } = g;
  const trial = state.trial;
  const inReplay = state.phase === "replay" || state.phase === "verdict";

  const views = useMemo(() => cellViews(state), [state]);

  const ghost = useMemo<GhostPos | null>(() => {
    if (!inReplay || !trial || state.replayStep < 1) return null;
    const idx = Math.min(state.replayStep, trial.ayumu.taps.length) - 1;
    const cell = cellOf(trial.board, trial.ayumu.taps[idx].value);
    return { row: cell.row, col: cell.col, step: state.replayStep };
  }, [inReplay, trial, state.replayStep]);

  const status = bezelStatus(state);
  const youWon = !!state.outcome?.correct && !!trial && !trial.ayumu.correct;

  const verdictRim = !state.outcome
    ? "rgba(255,255,255,0.28)"
    : state.outcome.correct && trial && !trial.ayumu.correct
      ? "rgba(52,211,153,0.55)"
      : state.outcome.correct
        ? "rgba(255,255,255,0.3)"
        : trial?.ayumu.correct
          ? "rgba(255,178,36,0.5)"
          : "rgba(255,93,93,0.5)";

  const verdictBadge = !state.outcome
    ? null
    : state.outcome.correct && trial && !trial.ayumu.correct
      ? { text: "YOU BEAT THE CHIMP", cls: "border-good/30 bg-good/10 text-good" }
      : state.outcome.correct
        ? { text: "DEAD HEAT — BOTH CLEAR", cls: "border-lab-line bg-white/[0.05] text-lab-dim" }
        : trial?.ayumu.correct
          ? { text: "THE CHIMP TOOK THIS ONE", cls: "border-ayumu/30 bg-ayumu/10 text-ayumu" }
          : { text: "NOBODY GOT IT", cls: "border-bad/30 bg-bad/10 text-bad" };

  const footer = (() => {
    switch (state.phase) {
      case "ready":
        return (
          <>
            <button
              onPointerDown={g.startTrial}
              aria-label="Start trial"
              className="group relative h-16 w-16"
            >
              <span
                aria-hidden
                className="absolute inset-0 rounded-full border border-white/40"
                style={{ animation: "ping-ring 2.4s cubic-bezier(0,0,0.2,1) infinite" }}
              />
              <span
                aria-hidden
                className="absolute inset-0 rounded-full border border-white/25"
                style={{
                  animation: "ping-ring 2.4s cubic-bezier(0,0,0.2,1) 1.2s infinite",
                }}
              />
              <span
                className="absolute inset-0 overflow-hidden rounded-full transition-transform duration-150 group-active:scale-[0.96]"
                style={{
                  background:
                    "radial-gradient(circle at 50% 28%, #ffffff 0%, #eef1f4 45%, #c3cdd8 100%)",
                  animation: "breathe 2.4s ease-in-out infinite",
                }}
              >
                <span
                  aria-hidden
                  className="absolute inset-[-20%]"
                  style={{
                    background:
                      "radial-gradient(circle at 30% 40%, rgba(255,255,255,0.55), transparent 55%)",
                    filter: "blur(8px)",
                    animation: "orb-drift 7s ease-in-out infinite alternate",
                  }}
                />
              </span>
            </button>
            <div className="rounded-full border border-lab-line bg-white/[0.03] px-4 py-1.5 backdrop-blur-sm">
              <span
                className="shimmer text-[10px] tracking-[0.25em] text-lab-faint"
                data-text={`${trial?.rung.label} — TAP THE CIRCLE TO START`}
              >
                {trial?.rung.label} — TAP THE CIRCLE TO START
              </span>
            </div>
          </>
        );
      case "exposure":
      case "recall":
        return (
          <div className="text-[10px] tracking-[0.25em] text-lab-faint">
            TAP 1 → {trial?.rung.digits} IN ORDER
          </div>
        );
      case "reveal":
        return state.outcome?.correct ? (
          <div className="digit animate-pop-in text-xl text-good">✓ CLEAR</div>
        ) : (
          <div className="digit animate-pop-in text-xl text-bad">
            ✗ TAPPED {state.outcome?.wrongTapped} — NEEDED {state.outcome?.failedNeed}
          </div>
        );
      case "replay":
        return (
          <div className="text-[10px] tracking-[0.25em] text-lab-faint">
            WATCHING AYUMU · TAP TO SKIP
          </div>
        );
      default:
        return null;
    }
  })();

  return (
    <div
      className="game-surface relative flex h-dvh flex-col overflow-hidden"
      data-phase={phaseGroup(state)}
    >
      <div className="bg-dots" aria-hidden />
      <div className="bg-vignette" aria-hidden />

      <div className="relative z-10 flex h-full min-h-0 flex-col">
        <Hud
          rungLabel={trial?.rung.label ?? ""}
          lives={state.lives}
          you={g.scores.you}
          ayumu={g.scores.ayumu}
          muted={g.muted}
          onToggleMute={g.toggleMute}
          onHelp={g.openAbout}
        />

        <div
          className="relative flex min-h-0 flex-1 flex-col"
          onPointerDown={g.advance}
        >
          <main className="relative flex min-h-0 flex-1 items-center justify-center px-3">
            {state.message && (
              <div
                key={`${state.message}-${trial?.id}`}
                className="animate-rise-fade absolute top-2 z-20 rounded-full border border-ayumu/30 bg-ayumu/10 px-3 py-1 text-[10px] tracking-[0.25em] text-ayumu"
              >
                {state.message}
              </div>
            )}
            {trial && (
              <div
                className="relative w-full"
                style={{
                  maxWidth: `min(100%, calc((100dvh - 17rem) * ${
                    trial.board.cols / trial.board.rows
                  }))`,
                }}
              >
                <div className="phase-glow" aria-hidden />

                {/* the lab instrument: chassis bezel around the sacred black field */}
                <div
                  className="relative rounded-[20px] border border-lab-line p-2.5"
                  style={{
                    background: "linear-gradient(180deg, #17181b, #0e0f10)",
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,0.06), 0 30px 60px -30px rgba(0,0,0,0.9)",
                  }}
                >
                  <div className="beam-rim" aria-hidden />
                  <div className="flex items-center justify-between px-2 pb-2 pt-0.5 text-[9px] tracking-[0.25em] text-lab-faint">
                    <span>PRI · KYOTO — WM TASK</span>
                    <span className="flex items-center gap-2">
                      {status.shimmer ? (
                        <span
                          className="shimmer"
                          data-text={status.word}
                          style={{ "--shimmer": status.color } as CSSProperties}
                        >
                          {status.word}
                        </span>
                      ) : (
                        <span style={{ color: status.color }}>{status.word}</span>
                      )}
                      <span
                        className={`led ${status.blink ? "led-blink" : ""}`}
                        style={{
                          background: status.color,
                          boxShadow: `0 0 8px ${status.color}`,
                        }}
                        aria-hidden
                      />
                    </span>
                  </div>

                  <div
                    className="relative overflow-hidden rounded-[10px] bg-lab-screen p-2"
                    style={{
                      boxShadow:
                        "inset 0 0 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05)",
                    }}
                  >
                    <Board
                      cols={trial.board.cols}
                      rows={trial.board.rows}
                      views={views}
                      ghost={ghost}
                      onCellTap={
                        state.phase === "exposure" || state.phase === "recall"
                          ? g.tapCell
                          : undefined
                      }
                      dimmed={state.phase === "verdict"}
                    />

                    {state.phase === "verdict" && state.outcome && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                        {youWon && <ConfettiBurst />}
                        <div
                          className="lab-card rim-lit animate-pop-in relative rounded-2xl px-7 py-5 text-center"
                          style={{ "--rim": verdictRim } as CSSProperties}
                        >
                          <div
                            className="blur-up text-[10px] tracking-[0.3em] text-lab-faint"
                            style={{ "--i": 0 } as CSSProperties}
                          >
                            SAME BOARD — HEAD TO HEAD
                          </div>
                          <div
                            className="digit blur-up mt-3 text-2xl leading-tight"
                            style={{ "--i": 1 } as CSSProperties}
                          >
                            <span className={state.outcome.correct ? "text-good" : "text-bad"}>
                              YOU {state.outcome.correct ? "✓" : "✗"}
                            </span>{" "}
                            <span className="text-base tabular-nums text-lab-dim">
                              {state.outcome.totalMs === null ? (
                                "—"
                              ) : (
                                <NumberTicker
                                  value={state.outcome.totalMs / 1000}
                                  decimals={1}
                                  suffix="s"
                                  durationMs={600}
                                  delayMs={150}
                                />
                              )}
                            </span>
                          </div>
                          <div
                            className="digit blur-up mt-1 text-2xl leading-tight"
                            style={{ "--i": 2 } as CSSProperties}
                          >
                            <span className={trial.ayumu.correct ? "text-ayumu" : "text-bad"}>
                              AYUMU {trial.ayumu.correct ? "✓" : "✗"}
                            </span>{" "}
                            <span className="text-base tabular-nums text-lab-dim">
                              <NumberTicker
                                value={trial.ayumu.totalMs / 1000}
                                decimals={1}
                                suffix="s"
                                durationMs={600}
                                delayMs={300}
                              />
                            </span>
                          </div>
                          {verdictBadge && (
                            <div className="blur-up mt-3" style={{ "--i": 3 } as CSSProperties}>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] tracking-[0.2em] ${verdictBadge.cls}`}
                              >
                                {verdictBadge.text}
                              </span>
                            </div>
                          )}
                          <div
                            className="blur-up mt-4 text-[10px] tracking-[0.3em] text-lab-faint"
                            style={{ "--i": 4 } as CSSProperties}
                          >
                            <span className="shimmer" data-text="TAP TO CONTINUE">
                              TAP TO CONTINUE
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </main>

          <footer className="flex h-32 shrink-0 flex-col items-center justify-center gap-3 px-4 pb-2 text-center">
            {footer}
          </footer>
        </div>
      </div>

      {state.phase === "results" && trial && (
        <ResultsScreen
          history={state.history}
          reached={trial.rung}
          newBest={g.newBest}
          bestLabel={g.best.label}
          runs={g.runs}
          onRetry={g.retry}
          onAbout={g.openAbout}
        />
      )}
      {g.overlay !== "none" && (
        <IntroOverlay mode={g.overlay} onClose={g.closeOverlay} />
      )}
    </div>
  );
}
