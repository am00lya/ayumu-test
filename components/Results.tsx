"use client";

import { useMemo } from "react";
import { results as words } from "@/content/words";
import type { Rung } from "@/lib/engine";
import { binByExposure, STUDY, tally, type TrialRecord } from "@/lib/stats";
import { ExposureChart } from "./ExposureChart";

interface ResultsProps {
  history: TrialRecord[];
  reached: Rung;
  newBest: boolean;
  /** take focus, for someone playing with a keyboard */
  focusAction: boolean;
  onRetry: () => void;
  onAbout: () => void;
}

/** What the page shows once someone is out of strikes, in place of the screen. */
export function Results({
  history,
  reached,
  newBest,
  focusAction,
  onRetry,
  onAbout,
}: ResultsProps) {
  const bins = useMemo(() => binByExposure(history), [history]);
  const t = useMemo(() => tally(history), [history]);
  return (
    <section className="done">
      <h2 className="heading">{words.heading(t.you, t.ayumu)}</h2>
      <p className="lead">
        {words.reached(reached)} {words.boards(t.you, t.ayumu, t.total)} {newBest ? words.newBest : ""}
      </p>

      <div className="split">
        <figure>
          <ExposureChart bins={bins} />
          <figcaption className="caption">
            {words.chart.captionLead}{" "}
            <a className="link" href={STUDY.doiUrl} target="_blank" rel="noreferrer">
              {words.chart.captionPaper}
            </a>
            {bins.length === 0
              ? `${words.chart.captionTailNoDots} ${words.chart.none}`
              : words.chart.captionTail}
          </figcaption>
        </figure>
        <div className="prose idea">
          {words.idea.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={onRetry} autoFocus={focusAction}>
          {words.again}
        </button>
        <button type="button" className="link" onClick={onAbout}>
          {words.more}
        </button>
      </div>
    </section>
  );
}
