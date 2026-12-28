import { results } from "@/content/words";
import { seconds } from "@/lib/engine";
import { STUDY, type ExposureBin } from "@/lib/stats";

const words = results.chart;

/**
 * Share of boards right against how long the numbers showed. The two lines are
 * the study's, named at their right-hand ends. The dots are the player's own
 * boards, with the counts written in a row under the axis, so no label ever
 * sits on top of a line. Shorter flashes are to the right.
 */
export function ExposureChart({ bins }: { bins: ExposureBin[] }) {
  const W = 430;
  const H = 262;
  const padL = 46;
  const padR = 104;
  const padT = 14;
  const padB = 62;

  const x = (ms: number) => padL + ((650 - ms) / 440) * (W - padL - padR);
  const y = (share: number) => padT + (1 - share) * (H - padT - padB);
  const path = (pts: { ms: number; acc: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.ms)} ${y(p.acc)}`).join(" ");

  const yours = bins.map((b) => ({ ...b, acc: b.right / b.n }));
  const base = H - padB;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="chart w-full"
      role="img"
      aria-label={words.label}
    >
      {[0, 0.5, 1].map((v) => (
        <g key={v}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(v)}
            y2={y(v)}
            stroke="var(--hairline)"
            strokeWidth={1}
          />
          <text x={padL - 9} y={y(v) + 4.5} textAnchor="end" fontSize={13} fill="var(--faint)">
            {v === 1 ? "100%" : v * 100}
          </text>
        </g>
      ))}

      {/* under the axis: the flash time, then how the player did at it */}
      {STUDY.ayumu.map((p) => {
        const bin = bins.find((b) => b.ms === p.ms);
        return (
          <g key={p.ms}>
            <text x={x(p.ms)} y={base + 21} textAnchor="middle" fontSize={13} fill="var(--faint)">
              {seconds(p.ms)} s
            </text>
            {bin && (
              <text
                x={x(p.ms)}
                y={base + 43}
                textAnchor="middle"
                fontSize={14}
                fontWeight={600}
                fill="var(--ink)"
              >
                {bin.right} of {bin.n}
              </text>
            )}
          </g>
        );
      })}
      <path d={path(STUDY.people)} fill="none" stroke="#9a9da5" strokeWidth={2} strokeLinecap="round" />
      <path d={path(STUDY.ayumu)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" />

      {yours.length > 1 && (
        <path d={path(yours)} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" />
      )}
      {yours.map((b) => (
        <circle
          key={b.ms}
          cx={x(b.ms)}
          cy={y(b.acc)}
          r={5}
          fill="var(--ink)"
          stroke="var(--paper)"
          strokeWidth={2}
        />
      ))}

      {/* each line is named just past its short-flash end, clear of everything */}
      <text x={x(210) + 10} y={y(STUDY.ayumu[2].acc) + 5} fontSize={14} fill="var(--accent)">
        {words.ayumu}
      </text>
      <text x={x(210) + 10} y={y(STUDY.people[2].acc) + 5} fontSize={14} fill="var(--muted)">
        {words.people}
      </text>
    </svg>
  );
}
