// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { CircuitBoardControls, CircuitBoardVariant } from "../pieces/circuit-board.js";

export interface CircuitBoardProps extends PieceProps, CircuitBoardControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: CircuitBoardVariant | undefined;
}

/**
 * Bundles of copper traces that leave a chip, turn, part and end in vias, with signals running along them.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const CircuitBoard: (props: CircuitBoardProps) => ReactElement;
