// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { OscillonControls, OscillonVariant } from "../pieces/oscillon.js";

export interface OscillonProps extends PieceProps, OscillonControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: OscillonVariant | undefined;
}

/**
 * A white-hot line draws a slow knot and leaves a woven sheet of deep blue light that shines in its folds.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Oscillon: (props: OscillonProps) => ReactElement;
