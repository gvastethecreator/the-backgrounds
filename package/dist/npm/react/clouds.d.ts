// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { CloudsControls, CloudsVariant } from "../pieces/clouds.js";

export interface CloudsProps extends PieceProps, CloudsControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: CloudsVariant | undefined;
}

/**
 * Large clouds with volume, lit by the sun or by the cities under them, and much clear sky.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Clouds: (props: CloudsProps) => ReactElement;
