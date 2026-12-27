// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface FlowStripesControls {
  /** Place. Without it, "dune". */
  place?: "dune" | "tide" | "macro" | "drift" | undefined;
  /** Ripple size: 2 to 60 %. Without it, 3.2. */
  size?: number | undefined;
  /** Forks: 0 to 100 %. Without it, 45. */
  forks?: number | undefined;
  /** Relief: 10 to 100 %. Without it, 50. */
  relief?: number | undefined;
  /** Sun height: 3 to 60 °. Without it, 16. */
  sun?: number | undefined;
  /** Sun from: 0 to 360 °. Without it, 170. */
  from?: number | undefined;
  /** Grain: 0 to 100 %. Without it, 50. */
  grain?: number | undefined;
  /** Travel: 0 to 6 cycles per loop. Without it, 1. */
  travel?: number | undefined;
  /** Shade, sand, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type FlowStripesVariant = "dune" | "tide" | "macro" | "drift";

/** Sand that the wind has combed into long ripples, with a low sun that draws every crest. */
declare const piece: Piece<FlowStripesControls, FlowStripesVariant>;
export default piece;
