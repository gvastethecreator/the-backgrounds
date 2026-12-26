// Written by `package/build.ts`.
import type { Effect, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface TextVeilControls {
  /** Area. Without it, "left". */
  area?: "left" | "right" | "top" | "bottom" | "center" | "page" | "full" | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [50,50]. */
  center?: Point | undefined;
  /** Size: 0 to 200 %. Without it, 90. */
  size?: number | undefined;
  /** Softness: 5 to 200 %. Without it, 80. */
  softness?: number | undefined;
  /** Darken: -1 to 1. Without it, 0.6. */
  darken?: number | undefined;
  /** Flatten: 0 to 1. Without it, 0.5. */
  flatten?: number | undefined;
  /** Blur: 0 to 12 %. Without it, 0. */
  blur?: number | undefined;
}

export type TextVeilVariant = "shade" | "milk" | "frost";

/** Calms and dims the part behind a text, or lightens it, until the words can be read. */
export default function TextVeil(options?: TextVeilControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: TextVeilVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
