// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { HorizonControls, HorizonVariant } from "../pieces/horizon.js";

export interface HorizonProps extends PieceProps, HorizonControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: HorizonVariant | undefined;
}

/**
 * The thin line of light on the edge of a planet, just before the sun comes out.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Horizon: (props: HorizonProps) => ReactElement;
