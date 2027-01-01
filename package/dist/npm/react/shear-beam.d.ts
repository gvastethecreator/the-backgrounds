// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { ShearBeamControls, ShearBeamVariant } from "../pieces/shear-beam.js";

export interface ShearBeamProps extends PieceProps, ShearBeamControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: ShearBeamVariant | undefined;
}

/**
 * A cone of straight light rays crosses itself at one bright point over black.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const ShearBeam: (props: ShearBeamProps) => ReactElement;
