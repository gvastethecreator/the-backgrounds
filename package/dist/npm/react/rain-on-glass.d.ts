// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { RainOnGlassControls, RainOnGlassVariant } from "../pieces/rain-on-glass.js";

export interface RainOnGlassProps extends PieceProps, RainOnGlassControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: RainOnGlassVariant | undefined;
}

/**
 * Drops running down a wet window, with a blurred street or garden behind.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const RainOnGlass: (props: RainOnGlassProps) => ReactElement;
