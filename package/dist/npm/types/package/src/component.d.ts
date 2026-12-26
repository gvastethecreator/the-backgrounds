import type { ReactElement } from "react";
import { type LayerProps } from "./layer.js";
import { type Look, type Piece } from "./piece.js";
export interface PieceProps extends LayerProps, Look {
}
/** What each file of `react/` draws with its piece. Every other prop is a control. */
export declare function PieceLayer({ piece, className, style, fallback, paused, pauseButton, maxFps, maxPixels, adapt, ...props }: PieceProps & {
    piece: Piece;
}): ReactElement;
