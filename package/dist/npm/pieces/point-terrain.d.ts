// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface PointTerrainControls {
  /** Spacing: 6 to 80 px. Without it, 13. */
  density?: number | undefined;
  /** Point size: 5 to 100 %. Without it, 34. */
  size?: number | undefined;
  /** Relief: 0 to 100 %. Without it, 60. */
  relief?: number | undefined;
  /** Hill size: 30 to 250 %. Without it, 100. */
  scale?: number | undefined;
  /** Camera tilt: 40 to 86 °. Without it, 79. */
  tilt?: number | undefined;
  /** Style. Without it, "dots". */
  style?: "dots" | "mesh" | undefined;
  /** Fade: 0 to 100 %. Without it, 50. */
  fade?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Sky, haze, shade, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type PointTerrainVariant = "data-sea" | "survey" | "wide-swell" | "stipple" | "overlook";

/** Slow hills made of points or of a fine net, seen in perspective until they melt into the haze. */
declare const piece: Piece<PointTerrainControls, PointTerrainVariant>;
export default piece;
