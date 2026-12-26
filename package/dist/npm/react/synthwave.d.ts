// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SynthwaveControls, SynthwaveVariant } from "../pieces/synthwave.js";

export interface SynthwaveProps extends PieceProps, SynthwaveControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SynthwaveVariant | undefined;
}

/**
 * A valley of glowing lines between sharp peaks, with a low sun at its end, and you glide along it.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Synthwave: (props: SynthwaveProps) => ReactElement;
