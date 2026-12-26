// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SmokeControls, SmokeVariant } from "../pieces/smoke.js";

export interface SmokeProps extends PieceProps, SmokeControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SmokeVariant | undefined;
}

/**
 * A few thin sheets of smoke that rise, open and curl in the dark, or pale steam on white.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Smoke: (props: SmokeProps) => ReactElement;
