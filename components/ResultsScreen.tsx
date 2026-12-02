"use client";

import { useMemo, type CSSProperties } from "react";
import type { Rung } from "@/lib/engine";
import {
  avgInterTapMs,
  binByExposure,
  maskingSummary,
  STUDY,
  tally,
  type TrialRecord,
} from "@/lib/stats";
import type { RunSummary } from "@/lib/storage";
import { ExposureChart } from "./ExposureChart";
import { NumberTicker } from "./NumberTicker";

interface ResultsScreenProps {
  history: TrialRecord[];
  reached: Rung;
  newBest: boolean;
  bestLabel: string;
  runs: RunSummary[];
  onRetry: () => void;
  onAbout: () => void;
}

function Tile({
  label,
  value,
  total,
  sub,
  index,
  accent,
}: {
  label: string;
  value: number;
  total?: number;
  sub?: string;
  index: number;
  accent?: boolean;
}) {
  return (
    <div
      className="lab-card hover-glow blur-up rounded-xl p-4"
      style={{ "--i": index } as CSSProperties}
    >
      <div className="text-[10px] tracking-[0.25em] text-lab-faint">{label}</div>
      <div
        className={`digit mt-1.5 text-3xl tabular-nums ${accent ? "text-ayumu" : "text-lab-fg"}`}
      >
        <NumberTicker value={value} durationMs={800} delayMs={200 + index * 120} />
        {total !== undefined && (
          <span className="text-lg text-lab-faint">/{total}</span>
        )}
      </div>
      {sub && (
        <div className="mt-1 text-[10px] tracking-[0.1em] text-lab-dim">{sub}</div>
      )}
    </div>
  );
}

export function ResultsScreen({
  history,
  reached,
  newBest,
  bestLabel,
  runs,
  onRetry,
  onAbout,
}: ResultsScreenProps) {
  const bins = useMemo(() => binByExposure(history), [history]);
  const t = useMemo(() => tally(history), [history]);
  const mask = useMemo(() => maskingSummary(history), [history]);
  const gap = useMemo(() => avgInterTapMs(history), [history]);
  const previous = runs.slice(1, 6);

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-lab-bg">
      {/* quiet texture + one light source over the headline */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage: "linear-gradient(to bottom, #000, transparent 80%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000, transparent 80%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[380px]"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 50% 0%, rgba(255,255,255,0.09), transparent 70%)",
          animation: "fade-in 1s var(--ease-out) both",
        }}
      />

      <div className="relative mx-auto max-w-2xl space-y-7 px-5 py-9">
        <div className="blur-up" style={{ "--i": 0 } as CSSProperties}>
          <div className="text-[11px] tracking-[0.3em] text-bad">RUN OVER</div>
          <h1
            className="digit grad-text mt-1.5 text-4xl sm:text-5xl"
            style={{ textWrap: "balance" }}
          >
            {reached.label}
          </h1>
          <div className="lamp-line mt-4 w-3/5" />
          <div className="lamp-bloom -mb-16 w-3/5" />
          <div className="relative mt-3 text-[11px] tracking-[0.2em]">
            {newBest ? (
              <span
                className="animate-pop-in inline-flex items-center gap-2 rounded-full border border-ayumu/40 bg-ayumu/10 px-3 py-1.5 text-ayumu"
                style={{ animationDelay: "400ms" }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-ayumu"
                  style={{ boxShadow: "0 0 8px #ffb224" }}
                />
                <span className="shimmer" data-text="NEW PERSONAL BEST"
                  style={{ "--shimmer": "#ffd98a" } as CSSProperties}
                >
                  NEW PERSONAL BEST
                </span>
              </span>
            ) : bestLabel ? (
              <span className="text-lab-dim">BEST — {bestLabel}</span>
            ) : null}
          </div>
        </div>

        <div className="relative grid grid-cols-3 gap-3">
          <Tile label="YOU" value={t.you} total={t.total} sub="boards cleared" index={1} />
          <Tile label="AYUMU" value={t.ayumu} total={t.total} sub="same boards" index={2} accent />
          <Tile
            label="TAP GAP"
            value={gap ?? 0}
            sub={gap === null ? "no data" : `ms · ayumu ~${STUDY.ayumuInterTapMs}`}
            index={3}
          />
        </div>

        <div
          className="lab-card blur-up relative rounded-xl p-4"
          style={{ "--i": 4 } as CSSProperties}
        >
          <div className="text-[10px] tracking-[0.25em] text-lab-faint">
            ACCURACY VS EXPOSURE TIME
          </div>
          <div className="mb-3 mt-0.5 text-[11px] text-lab-dim">
            Study curves are 5 digits (Inoue &amp; Matsuzawa 2007); your points are
            this run.
          </div>
          {bins.length > 0 ? (
            <div className="relative">
              {/* the chart's own colors become its glow */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 scale-[1.04] opacity-30 blur-[14px]"
              >
                <ExposureChart bins={bins} animate={false} />
              </div>
              <div className="relative">
                <ExposureChart bins={bins} />
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-[12px] tracking-[0.15em] text-lab-faint">
              REACH THE TIMED RUNGS TO PLOT YOUR CURVE
              <div className="mt-4 opacity-70">
                <ExposureChart bins={[]} />
              </div>
            </div>
          )}
          {mask && (
            <div className="mt-3 border-t border-lab-line pt-3 text-[11px] tracking-[0.12em] text-lab-dim">
              HIDE-ON-TAP BOARDS — YOU {mask.you}/{mask.n} ·{" "}
              <span className="text-ayumu/90">AYUMU {mask.ayumu}/{mask.n}</span>
            </div>
          )}
        </div>

        <p
          className="blur-up text-[13px] leading-relaxed text-lab-dim"
          style={{ "--i": 5, textWrap: "pretty" } as CSSProperties}
        >
          In the study behind this game, Ayumu the chimpanzee held ~80% accuracy
          even at 210 ms while humans fell toward 40%. The cognitive tradeoff
          hypothesis says we traded that photographic grip on the world for
          language — the board slips away because you&apos;re busy naming it.{" "}
          <a
            href={STUDY.doiUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-lab-faint underline-offset-4 transition-colors duration-150 hover:text-lab-fg"
          >
            The paper
          </a>
          .
        </p>

        <div className="blur-up flex gap-3" style={{ "--i": 6 } as CSSProperties}>
          <button
            onClick={onRetry}
            className="flex-1 rounded-xl bg-lab-fg py-3.5 text-[13px] font-bold tracking-[0.25em] text-black transition-[transform,filter] duration-150 hover:brightness-90 active:scale-[0.97]"
          >
            RUN IT BACK
          </button>
          <button
            onClick={onAbout}
            className="hover-glow rounded-xl border border-lab-line px-5 py-3.5 text-[13px] tracking-[0.25em] text-lab-dim transition-colors duration-150 hover:text-lab-fg"
          >
            THE SCIENCE
          </button>
        </div>

        {previous.length > 0 && (
          <div className="blur-up space-y-2" style={{ "--i": 7 } as CSSProperties}>
            <div className="hairline-fade" />
            <div className="pt-1 text-[10px] tracking-[0.25em] text-lab-faint">
              PREVIOUS RUNS
            </div>
            {previous.map((r) => (
              <div
                key={r.at}
                className="flex justify-between rounded-lg border border-transparent px-2 py-1.5 text-[11px] tracking-[0.1em] text-lab-dim transition-colors duration-150 hover:border-lab-line hover:bg-white/[0.02]"
              >
                <span>{r.rungLabel}</span>
                <span className="tabular-nums">
                  YOU {r.you} · <span className="text-ayumu/80">AYU {r.ayumu}</span> /{" "}
                  {r.trials}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
