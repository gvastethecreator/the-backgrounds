// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { PlasmaControls, PlasmaVariant } from "../pieces/plasma.js";

export interface PlasmaProps extends PieceProps, PlasmaControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: PlasmaVariant | undefined;
}

/**
 * Thin veils of light that fold into a stream, a flame or a corona.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Plasma: (props: PlasmaProps) => ReactElement;
