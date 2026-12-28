import { mulberry32, shuffled } from "./rng";

export interface BoardCell {
  /** place in the order to tap, from 1 */
  value: number;
  /** the number drawn on the square */
  label: number;
  row: number;
  col: number;
}

export interface Board {
  seed: number;
  cols: number;
  rows: number;
  /** One entry per number, in the order they should be tapped. */
  cells: BoardCell[];
}

/**
 * `fromOneToNine`: the paper's limited-hold task showed five numerals picked
 * at random from 1 to 9 (2, 3, 5, 8, 9, say), so the timed boards do the same.
 * Otherwise the numbers run 1, 2, 3 and up.
 */
export function generateBoard(
  seed: number,
  digits: number,
  cols: number,
  rows: number,
  fromOneToNine: boolean
): Board {
  const rng = mulberry32(seed);
  const slots = shuffled(
    rng,
    Array.from({ length: cols * rows }, (_, i) => i)
  ).slice(0, digits);
  const labels = fromOneToNine
    ? shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9])
        .slice(0, digits)
        .sort((a, b) => a - b)
    : Array.from({ length: digits }, (_, i) => i + 1);
  const cells = slots.map((slot, i) => ({
    value: i + 1,
    label: labels[i],
    row: Math.floor(slot / cols),
    col: slot % cols,
  }));
  return { seed, cols, rows, cells };
}

export function cellOf(board: Board, value: number): BoardCell {
  return board.cells[value - 1];
}
