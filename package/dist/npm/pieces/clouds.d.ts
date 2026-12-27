// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CloudsControls {
  /** Kind. Without it, "heap". */
  kind?: "heap" | "sea" | "roof" | "city" | undefined;
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [70,20]. */
  place?: Point | undefined;
  /** Size: 30 to 160 %. Without it, 110. */
  size?: number | undefined;
  /** Billows: 0 to 100 %. Without it, 55. */
  billows?: number | undefined;
  /** Sun: `[x, y]` in percent, from the lower left corner. Without it, [8,78]. */
  sun?: Point | undefined;
  /** Backlight: 0 to 100 %. Without it, 25. */
  behind?: number | undefined;
  /** Shadow: 0 to 100 %. Without it, 50. */
  shadow?: number | undefined;
  /** Haze: 0 to 100 %. Without it, 30. */
  haze?: number | undefined;
  /** Shade, horizon, sky, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type CloudsVariant = "fair" | "golden" | "window" | "storm" | "city";

/** Large clouds with volume, lit by the sun or by the cities under them, and much clear sky. */
declare const piece: Piece<CloudsControls, CloudsVariant>;
export default piece;
