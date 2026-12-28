"use client";

import { memo } from "react";

export type CellDisplay = "empty" | "digit" | "digitDim" | "mask";

export interface CellView {
  /** place in the tapping order */
  value: number;
  /** the number drawn on the square */
  label: number;
  row: number;
  col: number;
  display: CellDisplay;
  mark?: "wrong" | "needed";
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
}

/** The numbers and squares on the black screen, plus Ayumu's blue outline during his turn. */
export const Board = memo(function Board({
  cols,
  rows,
  views,
  ghost,
  onCellTap,
}: BoardProps) {
  // In reading order, not number order, so tabbing through the squares with a
  // keyboard doesn't give the answer away.
  const ordered = [...views].sort((a, b) => a.row - b.row || a.col - b.col);

  return (
    <div className="field">
      <div className="cells">
        {ordered.map((v) => {
          const tappable =
            !!onCellTap && (v.display === "digit" || v.display === "mask");
          const shown = v.display === "digit" || v.display === "digitDim";
          return (
            <button
              key={`${v.row}-${v.col}`}
              type="button"
              className="cell"
              style={{ gridRowStart: v.row + 1, gridColumnStart: v.col + 1 }}
              disabled={!tappable}
              aria-hidden={v.display === "empty" ? true : undefined}
              aria-label={v.display === "mask" ? "hidden number" : undefined}
              onPointerDown={
                tappable
                  ? (e) => {
                      e.preventDefault();
                      onCellTap(v.value);
                    }
                  : undefined
              }
              // a click with no pointer behind it is the keyboard
              onClick={
                tappable
                  ? (e) => {
                      if (e.detail === 0) onCellTap(v.value);
                    }
                  : undefined
              }
            >
              {v.display === "mask" && <span className="mask" />}
              {shown && (
                <span className={v.display === "digitDim" ? "digit dim" : "digit"}>
                  {v.label}
                </span>
              )}
              {v.mark && (
                <span className={v.mark === "wrong" ? "mark wrong" : "mark"} />
              )}
            </button>
          );
        })}
      </div>
      {ghost && (
        <div
          className="ghost"
          style={{
            left: `${((ghost.col + 0.5) / cols) * 100}%`,
            top: `${((ghost.row + 0.5) / rows) * 100}%`,
          }}
        >
          <span key={ghost.step} />
        </div>
      )}
    </div>
  );
});
