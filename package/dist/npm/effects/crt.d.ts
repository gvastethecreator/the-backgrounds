// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CrtControls {
  /** Line size: 2 to 12 px. Without it, 4. */
  line?: number | undefined;
  /** Scanlines: 0 to 1. Without it, 0.5. */
  scanlines?: number | undefined;
  /** Phosphor: 0 to 1. Without it, 0.3. */
  phosphor?: number | undefined;
  /** Glow: 0 to 1. Without it, 0.4. */
  glow?: number | undefined;
  /** Curvature: 0 to 1. Without it, 0.15. */
  curvature?: number | undefined;
  /** Frame. Without it, "no". */
  frame?: "no" | "yes" | undefined;
  /** Screen. Without it, "color". */
  screen?: "color" | "mono" | undefined;
  /** Phosphor color: "#rrggbb". Without it, "#ffb000". */
  tint?: string | undefined;
}

export type CrtVariant = "studio" | "arcade" | "mono";

/** An old television or monitor: glowing lines, colored phosphor and a curved glass. */
export default function Crt(options?: CrtControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: CrtVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
