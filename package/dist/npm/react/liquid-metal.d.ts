// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { LiquidMetalControls, LiquidMetalVariant } from "../pieces/liquid-metal.js";

export interface LiquidMetalProps extends PieceProps, LiquidMetalControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: LiquidMetalVariant | undefined;
}

/**
 * A few drops of mercury, glass or lamp wax that join and part, with the lights of a photo studio on them.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const LiquidMetal: (props: LiquidMetalProps) => ReactElement;
