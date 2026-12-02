"use client";

import { STARTING_LIVES } from "@/lib/engine";

interface HudProps {
  rungLabel: string;
  lives: number;
  you: number;
  ayumu: number;
  muted: boolean;
  onToggleMute: () => void;
  onHelp: () => void;
}

export function Hud({
  rungLabel,
  lives,
  you,
  ayumu,
  muted,
  onToggleMute,
  onHelp,
}: HudProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-lab-line px-4 text-[11px] tracking-[0.18em] text-lab-dim">
      <div className="flex min-w-0 items-center gap-3">
        <span className="whitespace-nowrap font-bold text-lab-fg">AYUMU TEST</span>
        <span className="hidden items-center rounded-full border border-lab-line bg-white/[0.04] px-3 py-1 text-[10px] tracking-[0.2em] text-lab-dim sm:inline-flex">
          {rungLabel}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="whitespace-nowrap tabular-nums">
          YOU{" "}
          <span key={`y${you}`} className="animate-digit-pop inline-block text-lab-fg">
            {you}
          </span>{" "}
          ·{" "}
          <span className="text-ayumu/80">AYU</span>{" "}
          <span key={`a${ayumu}`} className="animate-digit-pop inline-block text-lab-fg">
            {ayumu}
          </span>
        </span>
        <span
          className="flex items-center gap-1"
          role="img"
          aria-label={`${lives} of ${STARTING_LIVES} lives left`}
        >
          {Array.from({ length: STARTING_LIVES }, (_, i) => (
            <span
              key={i}
              className={
                i < lives
                  ? "h-2.5 w-2.5 rounded-[2px] bg-lab-fg shadow-[0_0_6px_rgba(255,255,255,0.35)]"
                  : "life-lost h-2.5 w-2.5 rounded-[2px] border border-lab-faint"
              }
            />
          ))}
        </span>
        <button
          onClick={onToggleMute}
          className={`-m-1.5 p-2.5 transition-[transform,color] duration-150 active:scale-[0.96] hover:text-lab-fg ${
            muted ? "line-through opacity-60" : ""
          }`}
          aria-label={muted ? "unmute sounds" : "mute sounds"}
        >
          SND
        </button>
        <button
          onClick={onHelp}
          className="-m-1.5 p-2.5 font-bold text-lab-fg transition-transform duration-150 active:scale-[0.96]"
          aria-label="about this test"
        >
          ?
        </button>
      </div>
    </header>
  );
}
