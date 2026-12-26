// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface HalftoneControls {
  /** Style. Without it, "dots". */
  style?: "dots" | "lines" | "overprint" | undefined;
  /** Size: 3 to 32 px. Without it, 9. */
  size?: number | undefined;
  /** Angle: 0 to 90 °. Without it, 22. */
  angle?: number | undefined;
  /** Color. Without it, "picture". */
  paint?: "picture" | "ink" | undefined;
  /** Ink: "#rrggbb". Without it, "#22252e". */
  ink?: string | undefined;
  /** Second ink: "#rrggbb". Without it, "#1f56c4". */
  second?: string | undefined;
  /** Paper: "#rrggbb". Without it, "#fbf3e0". */
  paper?: string | undefined;
  /** Misprint: 0 to 8 px. Without it, 1.5. */
  misprint?: number | undefined;
}

export type HalftoneVariant = "comic" | "engraved" | "overprint";

/** Prints the picture with dots, engraved lines or two inks that cross, as a comic or a poster. */
export default function Halftone(options?: HalftoneControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: HalftoneVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
