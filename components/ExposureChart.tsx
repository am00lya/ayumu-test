"use client";

import { STUDY, type ExposureBin } from "@/lib/stats";

/**
 * Accuracy vs exposure time — the visual argument of the whole hypothesis.
 * X runs long->short exposure (left->right = harder). Hand-rolled SVG so the
 * chart wears the same lab aesthetic as the board. Series draw themselves in
 * sequence (stroke-dashoffset over a normalized pathLength).
 */
export function ExposureChart({
  bins,
  animate = true,
}: {
  bins: ExposureBin[];
  animate?: boolean;
}) {
  const W = 560;
  const H = 300;
  const padL = 44;
  const padR = 20;
  const padT = 24;
  const padB = 42;

  const msVals = [
    ...new Set([...STUDY.human.map((p) => p.ms), ...bins.map((b) => b.ms)]),
  ].sort((a, b) => b - a);
  const maxMs = msVals[0];
  const minMs = msVals[msVals.length - 1];
  const span = maxMs - minMs || 1;

  const x = (ms: number) => padL + ((maxMs - ms) / span) * (W - padL - padR);
  const y = (acc: number) => padT + (1 - acc) * (H - padT - padB);

  const linePath = (pts: { ms: number; acc: number }[]) =>
    [...pts]
      .sort((a, b) => b.ms - a.ms)
      .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.ms).toFixed(1)} ${y(p.acc).toFixed(1)}`)
      .join(" ");

  const youPts = bins.map((b) => ({ ms: b.ms, acc: b.youAcc }));

  const areaPath = (pts: { ms: number; acc: number }[]) => {
    const sorted = [...pts].sort((a, b) => b.ms - a.ms);
    if (sorted.length < 2) return "";
    const top = sorted
      .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.ms).toFixed(1)} ${y(p.acc).toFixed(1)}`)
      .join(" ");
    const last = sorted[sorted.length - 1];
    const first = sorted[0];
    return `${top} L${x(last.ms).toFixed(1)} ${y(0).toFixed(1)} L${x(first.ms).toFixed(1)} ${y(0).toFixed(1)} Z`;
  };

  const drawStyle = (delayMs: number) =>
    animate
      ? { animation: `draw-line 900ms var(--ease-out) ${delayMs}ms forwards` }
      : undefined;

  const fadeStyle = (delayMs: number) =>
    animate
      ? { animation: `fade-in 500ms var(--ease-out) ${delayMs}ms both` }
      : undefined;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] tracking-[0.15em] text-lab-dim">
        <span className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden>
            <line x1="0" y1="3" x2="18" y2="3" stroke="var(--color-lab-fg)" strokeWidth="2.5" />
          </svg>
          YOU (THIS RUN)
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden>
            <line x1="0" y1="3" x2="18" y2="3" stroke="var(--color-ayumu)" strokeWidth="2" />
          </svg>
          AYUMU · STUDY
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden>
            <line x1="0" y1="3" x2="18" y2="3" stroke="var(--color-study)" strokeWidth="2" strokeDasharray="4 3" />
          </svg>
          HUMANS · STUDY
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Accuracy versus exposure time: your run compared with the study's human and chimpanzee curves"
      >
        <defs>
          <linearGradient id="youFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line
              x1={padL}
              y1={y(v)}
              x2={W - padR}
              y2={y(v)}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <text
              x={padL - 8}
              y={y(v) + 3.5}
              textAnchor="end"
              fontSize={10}
              fill="var(--color-lab-faint)"
              style={{ fontFamily: "var(--font-lab)" }}
            >
              {Math.round(v * 100)}
            </text>
          </g>
        ))}

        {msVals.map((ms) => (
          <text
            key={ms}
            x={x(ms)}
            y={H - padB + 20}
            textAnchor="middle"
            fontSize={10}
            fill="var(--color-lab-dim)"
            style={{ fontFamily: "var(--font-lab)" }}
          >
            {ms}
          </text>
        ))}
        <text
          x={W - padR}
          y={H - 6}
          textAnchor="end"
          fontSize={9}
          letterSpacing="0.15em"
          fill="var(--color-lab-faint)"
          style={{ fontFamily: "var(--font-lab)" }}
        >
          EXPOSURE MS — SHORTER IS HARDER →
        </text>
        <text
          x={padL - 8}
          y={padT - 10}
          textAnchor="end"
          fontSize={9}
          fill="var(--color-lab-faint)"
          style={{ fontFamily: "var(--font-lab)" }}
        >
          %
        </text>

        {/* dashed line can't dash-draw — it fades in instead */}
        <path
          d={linePath(STUDY.human)}
          fill="none"
          stroke="var(--color-study)"
          strokeWidth={2}
          strokeDasharray="5 4"
          strokeLinecap="round"
          style={fadeStyle(150)}
        />
        <path
          d={linePath(STUDY.ayumu)}
          fill="none"
          stroke="var(--color-ayumu)"
          strokeWidth={2}
          strokeLinecap="round"
          {...(animate
            ? { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1, style: drawStyle(300) }
            : {})}
        />
        {youPts.length > 1 && (
          <>
            <path d={areaPath(youPts)} fill="url(#youFill)" style={fadeStyle(900)} />
            <path
              d={linePath(youPts)}
              fill="none"
              stroke="var(--color-lab-fg)"
              strokeWidth={2.5}
              strokeLinecap="round"
              {...(animate
                ? { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1, style: drawStyle(500) }
                : {})}
            />
          </>
        )}
        {bins.map((b, i) => {
          const labelX = Math.min(Math.max(x(b.ms), padL + 16), W - padR - 16);
          const labelY = b.youAcc > 0.86 ? y(b.youAcc) + 20 : y(b.youAcc) - 10;
          return (
            <g key={b.ms} style={fadeStyle(1000 + i * 90)}>
              <circle
                cx={x(b.ms)}
                cy={y(b.youAcc)}
                r={4.5}
                fill="var(--color-lab-fg)"
                stroke="var(--color-lab-bg)"
                strokeWidth={2}
              >
                <title>{`${b.ms} ms — you ${Math.round(b.youAcc * 100)}% over ${b.n} trial${b.n === 1 ? "" : "s"}`}</title>
              </circle>
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="var(--color-lab-fg)"
                style={{ fontFamily: "var(--font-lab)" }}
              >
                {Math.round(b.youAcc * 100)}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
