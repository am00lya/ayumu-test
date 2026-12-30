"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { about, intro, nav, say, title } from "@/content/words";
import { cellOf } from "@/lib/board";
import {
  REPLAY_BLANK,
  REPLAY_NUMBERS,
  useGame,
  type GameState,
} from "@/hooks/useGame";
import { Board, type CellView, type GhostPos } from "./Board";
import { Popup } from "./Popup";
import { Results } from "./Results";

/** What each numbered square shows right now. */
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
      return cells.map((c) => ({
        ...c,
        display: isCleared(c.value) ? ("empty" as const) : ("digit" as const),
      }));

    case "recall":
      return cells.map((c) => ({
        ...c,
        display: isCleared(c.value) ? ("empty" as const) : ("mask" as const),
      }));

    case "reveal": {
      if (!outcome || outcome.correct)
        return cells.map((c) => ({ ...c, display: "digitDim" as const }));
      return cells.map((c) => {
        if (isCleared(c.value)) return { ...c, display: "digitDim" as const };
        if (c.value === outcome.wrongTapped)
          return { ...c, display: "digit" as const, mark: "wrong" as const };
        if (c.value === outcome.failedNeed)
          return { ...c, display: "digit" as const, mark: "needed" as const };
        return { ...c, display: "digit" as const };
      });
    }

    case "replay":
    case "verdict": {
      if (replayStep === REPLAY_BLANK)
        return cells.map((c) => ({ ...c, display: "empty" as const }));
      if (replayStep === REPLAY_NUMBERS)
        return cells.map((c) => ({ ...c, display: "digit" as const }));
      const sim = trial.ayumu;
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

/** The line under the screen. */
function sentence(state: GameState): string {
  const trial = state.trial;
  if (!trial) return "";
  switch (state.phase) {
    case "ready":
      return `${state.voided ? `${say.voided} ` : ""}${say.ready(trial.rung)}`;
    case "exposure":
      return trial.rung.mode.kind === "onFirstTap" ? say.look : say.recall;
    case "recall":
      return say.recall;
    case "reveal":
      if (!state.outcome || state.outcome.correct) return say.right;
      return say.wrong(
        cellOf(trial.board, state.outcome.wrongTapped ?? 1).label,
        cellOf(trial.board, state.outcome.failedNeed ?? 1).label
      );
    case "replay":
      return say.replay;
    case "verdict":
      return say.verdict(!!state.outcome?.correct, trial.ayumu.correct);
    default:
      return "";
  }
}

/**
 * True while the person is driving with a keyboard. The next thing to press
 * then takes focus on its own, so Enter or Space keeps the game moving. With a
 * mouse or a finger nothing takes focus, so no focus ring appears uninvited.
 */
function useKeyboardInUse() {
  const [inUse, setInUse] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key === "Enter" || e.key === " ") setInUse(true);
    };
    const onPointer = () => setInUse(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);
  return inUse;
}

export default function GameClient() {
  const g = useGame();
  const keyboard = useKeyboardInUse();
  const { state } = g;
  const trial = state.trial;
  const ayumusTurn = state.phase === "replay" || state.phase === "verdict";
  const playing = state.phase === "exposure" || state.phase === "recall";

  const views = useMemo(() => cellViews(state), [state]);

  // The ring heads for the square Ayumu will tap next. Once his turn is over
  // it goes away, and the marks on the screen say how it ended.
  const ghost = useMemo<GhostPos | null>(() => {
    if (state.phase !== "replay" || !trial) return null;
    const { taps } = trial.ayumu;
    const firstShown =
      trial.rung.mode.kind === "onFirstTap" ? REPLAY_NUMBERS : 0;
    if (state.replayStep < firstShown) return null;
    const step = Math.max(state.replayStep, 0);
    const cell = cellOf(trial.board, taps[Math.min(step, taps.length - 1)].value);
    return { row: cell.row, col: cell.col, step };
  }, [state.phase, trial, state.replayStep]);

  const popOpen = g.overlay !== "none";
  const gridSize = trial
    ? ({ "--cols": trial.board.cols, "--rows": trial.board.rows } as CSSProperties)
    : undefined;

  return (
    <>
      <main className="col" inert={popOpen}>
        <header className="top">
          <h1 className="name">{title}</h1>
          <nav className="nav">
            <button type="button" className="quiet" onClick={g.openAbout}>
              {nav.about}
            </button>
            <button type="button" className="quiet" onClick={g.toggleMute}>
              {g.muted ? nav.soundOff : nav.soundOn}
            </button>
          </nav>
        </header>

        {state.phase === "results" && trial ? (
          <Results
            history={state.history}
            reached={trial.rung}
            newBest={g.newBest}
            focusAction={keyboard}
            onRetry={g.retry}
            onAbout={g.openAbout}
          />
        ) : (
          <>
            <div className="screen" onPointerDown={g.skip}>
              <div className="grid" style={gridSize}>
                {trial && (
                  <Board
                    cols={trial.board.cols}
                    rows={trial.board.rows}
                    views={views}
                    ghost={ghost}
                    onCellTap={playing ? g.tapCell : undefined}
                  />
                )}
                {/* not under an open pop-up, where its edge could show */}
                {state.phase === "ready" && !popOpen && (
                  <button
                    type="button"
                    className="start"
                    aria-label={say.start}
                    autoFocus={keyboard}
                    onPointerDown={g.startTrial}
                    onClick={(e) => {
                      if (e.detail === 0) g.startTrial();
                    }}
                  />
                )}
              </div>
              <div className="strip">{ayumusTurn ? say.screenLabel : ""}</div>
            </div>

            <div className="under">
              <p className="say" aria-live="polite">
                {sentence(state)}
              </p>
              {trial && (
                <div className="score">
                  <p>
                    <span>{say.you}</span> <span>{say.strikes(g.strikes.you)}</span>
                  </p>
                  <p>
                    <span>{say.ayumu}</span> <span>{say.strikes(g.strikes.ayumu)}</span>
                  </p>
                  <p className="rule">{say.ends}</p>
                </div>
              )}
              {state.phase === "verdict" && (
                <button type="button" className="btn" onClick={g.next} autoFocus={keyboard}>
                  {g.gameOver ? say.finish : say.next}
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {g.overlay === "intro" && (
        <Popup label={title} onClose={g.closeOverlay} roomy>
          <div className="prose">
            {intro.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <button type="button" className="btn" onClick={g.closeOverlay} autoFocus>
            {intro.button}
          </button>
        </Popup>
      )}

      {g.overlay === "about" && (
        <Popup label={about.heading} onClose={g.closeOverlay}>
          <h2 className="heading">{about.heading}</h2>
          <div className="prose">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              {about.sourcesLead}{" "}
              {about.sources.map((s, i) => (
                <span key={s.href}>
                  <a className="link" href={s.href} target="_blank" rel="noreferrer">
                    {s.label}
                  </a>
                  {i < about.sources.length - 1 ? ", " : ". "}
                </span>
              ))}
              {about.videoLead}{" "}
              <a className="link" href={about.video.href} target="_blank" rel="noreferrer">
                {about.video.label}
              </a>
              .
            </p>
          </div>
        </Popup>
      )}
    </>
  );
}
