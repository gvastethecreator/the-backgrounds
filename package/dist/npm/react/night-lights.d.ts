// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { NightLightsControls, NightLightsVariant } from "../pieces/night-lights.js";

export interface NightLightsProps extends PieceProps, NightLightsControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: NightLightsVariant | undefined;
}

/**
 * City lamps out of focus at night: a road, a far shore or strings of bulbs, as glowing discs.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const NightLights: (props: NightLightsProps) => ReactElement;
