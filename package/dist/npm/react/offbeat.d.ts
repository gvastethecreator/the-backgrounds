// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { OffbeatControls, OffbeatVariant } from "../pieces/offbeat.js";

export interface OffbeatProps extends PieceProps, OffbeatControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: OffbeatVariant | undefined;
}

/**
 * A leaning beam of thin horizontal dashes, with a different color on each side, that a slow pulse shakes apart.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Offbeat: (props: OffbeatProps) => ReactElement;
