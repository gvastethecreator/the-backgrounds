import type { ReactElement } from "react";
import { mount } from "../../engine/player/mount.ts";
import { Layer, type LayerProps } from "./layer.tsx";
import { fallbackOf, type Look, type Piece, planOf } from "./piece.ts";

export interface PieceProps extends LayerProps, Look {}

/** What each file of `react/` draws with its piece. Every other prop is a control. */
export function PieceLayer({
  piece, className, style, fallback, paused, pauseButton, maxFps, maxPixels, adapt, ...props
}: PieceProps & { piece: Piece }): ReactElement {
  // React has a `style` already, so a control with that name has another one here.
  const { pieceStyle, ...rest } = props as Look & Record<string, unknown>;
  const look = pieceStyle === undefined ? rest : { ...rest, style: pieceStyle };
  return (
    <Layer
      mount={mount}
      plan={() => planOf(piece, look)}
      mark={JSON.stringify(look)}
      fallback={fallback ?? fallbackOf(piece, look)}
      {...{ className, style, paused, pauseButton, maxFps, maxPixels, adapt }}
    />
  );
}
