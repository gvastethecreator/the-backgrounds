// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { DarkFieldControls, DarkFieldVariant } from "../pieces/dark-field.js";

export interface DarkFieldProps extends PieceProps, DarkFieldControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: DarkFieldVariant | undefined;
}

/**
 * Thin white threads of light run side by side in the dark, fold over like a hairpin and glow red where they bend.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const DarkField: (props: DarkFieldProps) => ReactElement;
