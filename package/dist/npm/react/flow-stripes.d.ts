// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { FlowStripesControls, FlowStripesVariant } from "../pieces/flow-stripes.js";

export interface FlowStripesProps extends PieceProps, FlowStripesControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: FlowStripesVariant | undefined;
}

/**
 * Sand that the wind has combed into long ripples, with a low sun that draws every crest.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const FlowStripes: (props: FlowStripesProps) => ReactElement;
