// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { DotFieldControls, DotFieldVariant } from "../pieces/dot-field.js";

export interface DotFieldProps extends PieceProps, DotFieldControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: DotFieldVariant | undefined;
}

/**
 * A field of fine dots, crosses or dashes that swell and brighten as a slow wave lifts them.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const DotField: (props: DotFieldProps) => ReactElement;
