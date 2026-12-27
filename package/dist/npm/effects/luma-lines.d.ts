// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LumaLinesControls {
  /** Lines: 12 to 140. Without it, 70. */
  lines?: number | undefined;
  /** Height: 0 to 40 %. Without it, 18. */
  height?: number | undefined;
  /** Thickness: 0.5 to 8 px. Without it, 1.5. */
  thickness?: number | undefined;
  /** Tilt: 0 to 1. Without it, 0.4. */
  tilt?: number | undefined;
  /** Softness: 0 to 100 %. Without it, 30. */
  softness?: number | undefined;
  /** Flat land: 0 to 100 %. Without it, 45. */
  flat?: number | undefined;
  /** Drawn with. Without it, "light". */
  paint?: "light" | "pen" | "glow" | undefined;
  /** Ink: "#rrggbb". Without it, "#1d2433". */
  ink?: string | undefined;
  /** Paper: "#rrggbb". Without it, "#f3ead8". */
  paper?: string | undefined;
}

export type LumaLinesVariant = "scan" | "plot" | "beam";

/** Draws the picture with lines that rise where there is light and hide each other, as a land seen from above. */
export default function LumaLines(options?: LumaLinesControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: LumaLinesVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
