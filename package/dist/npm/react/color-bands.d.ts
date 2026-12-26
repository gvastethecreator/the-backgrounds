// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { ColorBandsControls, ColorBandsVariant } from "../pieces/color-bands.js";

export interface ColorBandsProps extends PieceProps, ColorBandsControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: ColorBandsVariant | undefined;
}

/**
 * Wide bands of sprayed color, as on a printed poster, bare or behind fluted glass.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const ColorBands: (props: ColorBandsProps) => ReactElement;
