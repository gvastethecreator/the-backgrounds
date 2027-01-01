// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SwerveControls, SwerveVariant } from "../pieces/swerve.js";

export interface SwerveProps extends PieceProps, SwerveControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SwerveVariant | undefined;
}

/**
 * A ribbon of fine white lines that twists over black and breaks into glowing dust on one side.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Swerve: (props: SwerveProps) => ReactElement;
