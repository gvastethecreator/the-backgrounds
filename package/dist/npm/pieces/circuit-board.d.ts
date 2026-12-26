// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CircuitBoardControls {
  /** Look. Without it, "traces". */
  look?: "traces" | "board" | "drawing" | "die" | undefined;
  /** Chip: `[x, y]` in percent, from the lower left corner. Without it, [74,48]. */
  focus?: Point | undefined;
  /** Chip size: 40 to 800 px. Without it, 250. */
  chip?: number | undefined;
  /** Trace spacing: 5 to 40 px. Without it, 11. */
  pitch?: number | undefined;
  /** Trace width: 6 to 70 %. Without it, 20. */
  width?: number | undefined;
  /** Connections: 0 to 100 %. Without it, 65. */
  connections?: number | undefined;
  /** Signals: 0 to 100 %. Without it, 45. */
  signals?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type CircuitBoardVariant = "night" | "blueprint" | "classic" | "die" | "flex";

/** Bundles of copper traces that leave a chip, turn, part and end in vias, with signals running along them. */
declare const piece: Piece<CircuitBoardControls, CircuitBoardVariant>;
export default piece;
