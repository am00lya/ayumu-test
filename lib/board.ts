import { mulberry32, shuffled } from "./rng";

export interface BoardCell {
  value: number;
  row: number;
  col: number;
}

export interface Board {
  seed: number;
  cols: number;
  rows: number;
  /** One entry per digit, ordered by value (1..n). */
  cells: BoardCell[];
}

export function generateBoard(
  seed: number,
  digits: number,
  cols: number,
  rows: number
): Board {
  const rng = mulberry32(seed);
  const slots = shuffled(
    rng,
    Array.from({ length: cols * rows }, (_, i) => i)
  ).slice(0, digits);
  const cells = slots.map((slot, i) => ({
    value: i + 1,
    row: Math.floor(slot / cols),
    col: slot % cols,
  }));
  return { seed, cols, rows, cells };
}

export function cellOf(board: Board, value: number): BoardCell {
  return board.cells[value - 1];
}
