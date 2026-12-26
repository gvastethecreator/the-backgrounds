// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { MarbleControls, MarbleVariant } from "../pieces/marble.js";

export interface MarbleProps extends PieceProps, MarbleControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: MarbleVariant | undefined;
}

/**
 * A slab of polished stone with a few large veins, and the soft lights of a studio that slide over it.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Marble: (props: MarbleProps) => ReactElement;
