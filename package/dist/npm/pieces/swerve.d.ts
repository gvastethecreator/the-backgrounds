// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SwerveControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [70,50]. */
  place?: Point | undefined;
  /** Lines: 5 to 24. Without it, 15. */
  lines?: number | undefined;
  /** Ribbon width: 15 to 110 %. Without it, 62. */
  open?: number | undefined;
  /** Twist: 30 to 200 %. Without it, 100. */
  twist?: number | undefined;
  /** Dust: 0 to 85 %. Without it, 50. */
  dust?: number | undefined;
  /** Scatter: 5 to 60 %. Without it, 31. */
  scatter?: number | undefined;
  /** Line width: 0.8 to 5 px. Without it, 1.8. */
  width?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type SwerveVariant = "lime" | "cinder" | "abyss" | "ash";

/** A ribbon of fine white lines that twists over black and breaks into glowing dust on one side. */
declare const piece: Piece<SwerveControls, SwerveVariant>;
export default piece;
