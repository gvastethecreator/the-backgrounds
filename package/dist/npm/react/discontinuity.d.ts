// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { DiscontinuityControls, DiscontinuityVariant } from "../pieces/discontinuity.js";

export interface DiscontinuityProps extends PieceProps, DiscontinuityControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: DiscontinuityVariant | undefined;
}

/**
 * A slanted crack of light broken into steps, with thin glowing blades in two colors that slide past each other.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Discontinuity: (props: DiscontinuityProps) => ReactElement;
