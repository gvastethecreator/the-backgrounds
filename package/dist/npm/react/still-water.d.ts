// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { StillWaterControls, StillWaterVariant } from "../pieces/still-water.js";

export interface StillWaterProps extends PieceProps, StillWaterControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: StillWaterVariant | undefined;
}

/**
 * A calm pond that reflects the sky. Now and then a drop opens a ring that fades away.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const StillWater: (props: StillWaterProps) => ReactElement;
