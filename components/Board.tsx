"use client";

import { memo } from "react";

export type CellDisplay = "empty" | "digit" | "digitDim" | "mask";

export interface CellView {
  value: number;
  row: number;
  col: number;
  display: CellDisplay;
  mark?: "correct" | "wrong" | "needed";
}

export interface GhostPos {
  row: number;
  col: number;
  step: number;
}

interface BoardProps {
  cols: number;
  rows: number;
  views: CellView[];
  ghost: GhostPos | null;
  onCellTap?: (value: number) => void;
  dimmed?: boolean;
}

function digitColor(view: CellView): string {
  if (view.display === "digitDim") {
    return view.mark === "correct" ? "text-good/70" : "text-lab-faint";
  }
  if (view.mark === "wrong") return "text-bad";
  if (view.mark === "needed") return "text-good";
  return "text-lab-fg";
}

export const Board = memo(function Board({
  cols,
  rows,
  views,
  ghost,
  onCellTap,
  dimmed,
}: BoardProps) {
  const template = {
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gridTemplateRows: `repeat(${rows}, 1fr)`,
  };
  return (
    <div
      className={`relative w-full transition-opacity duration-200 ${
        dimmed ? "opacity-40" : "opacity-100"
      }`}
      style={{ aspectRatio: `${cols} / ${rows}` }}
    >
      <div className="grid h-full w-full gap-1.5" style={template}>
        {views.map((v) => {
          const tappable =
            onCellTap && (v.display === "digit" || v.display === "mask");
          return (
            <div
              key={v.value}
              style={{ gridRowStart: v.row + 1, gridColumnStart: v.col + 1 }}
              className={`relative [container-type:size] ${
                tappable ? "cursor-pointer" : ""
              }`}
              onPointerDown={
                tappable
                  ? (e) => {
                      e.preventDefault();
                      onCellTap(v.value);
                    }
                  : undefined
              }
            >
              {v.display === "mask" && (
                <div className="absolute inset-[11%] rounded-md bg-lab-fg" />
              )}
              {(v.display === "digit" || v.display === "digitDim") && (
                <div
                  className={`digit flex h-full w-full items-center justify-center text-[62cqh] leading-none ${
                    v.mark === "wrong" ? "animate-shake" : ""
                  } ${digitColor(v)}`}
                >
                  {v.value}
                </div>
              )}
              {v.mark === "wrong" && <div className="mark-ring text-bad" />}
              {v.mark === "needed" && <div className="mark-ring text-good" />}
            </div>
          );
        })}
      </div>
      {ghost && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-150 ease-(--ease-glide)"
            style={{
              height: `${(100 / rows) * 0.62}%`,
              left: `${((ghost.col + 0.5) / cols) * 100}%`,
              top: `${((ghost.row + 0.5) / rows) * 100}%`,
            }}
          >
            <div className="h-full w-full rounded-full border-2 border-ayumu bg-ayumu/10 shadow-[0_0_20px_rgba(255,178,36,0.35),inset_0_0_10px_rgba(255,178,36,0.2)]" />
            <div
              key={ghost.step}
              className="animate-tap-ping absolute inset-0 rounded-full border border-ayumu/70"
            />
          </div>
        </div>
      )}
    </div>
  );
});
