// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LensControls {
  /** Dispersion: 0 to 8 %. Without it, 5.5. */
  dispersion?: number | undefined;
  /** Curvature: -1 to 1. Without it, 0. */
  curvature?: number | undefined;
  /** Edge blur: 0 to 3 %. Without it, 0. */
  edgeBlur?: number | undefined;
  /** Clear center: 0 to 80 %. Without it, 15. */
  clear?: number | undefined;
}

export type LensVariant = "prism" | "vintage" | "fisheye";

/** Color fringes, a curved picture and soft edges, as in an old camera. */
export default function Lens(options?: LensControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: LensVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
