// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { TunnelControls, TunnelVariant } from "../pieces/tunnel.js";

export interface TunnelProps extends PieceProps, TunnelControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: TunnelVariant | undefined;
}

/**
 * A place you walk through: a long passage of stone, with the light that falls in from outside.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Tunnel: (props: TunnelProps) => ReactElement;
