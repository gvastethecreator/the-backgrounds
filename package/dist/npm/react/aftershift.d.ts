// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { AftershiftControls, AftershiftVariant } from "../pieces/aftershift.js";

export interface AftershiftProps extends PieceProps, AftershiftControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: AftershiftVariant | undefined;
}

/**
 * A glowing wave that rises over black and drags echoes and fine rows of light behind it.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Aftershift: (props: AftershiftProps) => ReactElement;
