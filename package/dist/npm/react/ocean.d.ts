// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { OceanControls, OceanVariant } from "../pieces/ocean.js";

export interface OceanProps extends PieceProps, OceanControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: OceanVariant | undefined;
}

/**
 * Open sea up to the horizon, with waves that come towards you and the sun broken into sparks on them.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Ocean: (props: OceanProps) => ReactElement;
