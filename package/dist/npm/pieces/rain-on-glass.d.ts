// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface RainOnGlassControls {
  /** Rain: 0 to 100 %. Without it, 50. */
  rain?: number | undefined;
  /** Drop size: 1 to 12 %. Without it, 6. */
  size?: number | undefined;
  /** Runs: 0 to 12. Without it, 4. */
  runs?: number | undefined;
  /** Fog: 0 to 100 %. Without it, 45. */
  fog?: number | undefined;
  /** Blur: 0 to 10 %. Without it, 4. */
  blur?: number | undefined;
  /** Scene. Without it, "city". */
  scene?: "city" | "garden" | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type RainOnGlassVariant = "night" | "morning" | "golden" | "condensation" | "neon";

/** Drops running down a wet window, with a blurred street or garden behind. */
declare const piece: Piece<RainOnGlassControls, RainOnGlassVariant>;
export default piece;
