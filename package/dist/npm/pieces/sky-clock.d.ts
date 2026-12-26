// Written by `package/build.ts`.
import type { Piece } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SkyClockControls {
  /** Time: 0 to 24 h. Without it, 18.9. */
  time?: number | undefined;
  /** Follow. Without it, "fixed". */
  follow?: "fixed" | "clock" | "scroll" | undefined;
  /** Haze: 0 to 100 %. Without it, 35. */
  haze?: number | undefined;
  /** Sun size: 0 to 20 % of the short side. Without it, 6. */
  sun?: number | undefined;
  /** Stars: 0 to 100 %. Without it, 50. */
  stars?: number | undefined;
  /** Horizon: 0 to 60 %. Without it, 20. */
  horizon?: number | undefined;
  /** Turn from the sun: 0 to 180 °. Without it, 0. */
  facing?: number | undefined;
  /** Air: "#rrggbb". Without it, "#74abff". */
  air?: string | undefined;
}

export type SkyClockVariant = "always-dusk" | "morning-air" | "blue-sunset" | "local-time" | "scroll-to-night";

/** A clear sky for each hour, from dawn to a night with stars. It can follow the real time or the scroll. */
declare const piece: Piece<SkyClockControls, SkyClockVariant>;
export default piece;
