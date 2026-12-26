import { AREA } from "./area.ts";
import { BEND } from "./bend.ts";
import { BLUE } from "./blue.ts";
import { CELLS } from "./cells.ts";
import { COLOR } from "./color.ts";
import { CURVE } from "./curve.ts";
import { EDGE } from "./edge.ts";
import { FLUTE } from "./flute.ts";
import { FRAME } from "./frame.ts";
import { GLYPH } from "./glyph.ts";
import { GRAIN } from "./grain.ts";
import { GROUND } from "./ground.ts";
import { HASH } from "./hash.ts";
import { HEXAGON } from "./hexagon.ts";
import { INK } from "./ink.ts";
import { LIGHT } from "./light.ts";
import { MEDIA } from "./media.ts";
import { MERGE } from "./merge.ts";
import { MOSAIC } from "./mosaic.ts";
import { NOISE } from "./noise.ts";
import { PYRAMID } from "./pyramid.ts";
import { SCATTER } from "./scatter.ts";
import { SHEET } from "./sheet.ts";
import { SKY } from "./sky.ts";
import { SOFT } from "./soft.ts";
import { SPECTRUM } from "./spectrum.ts";
import { SPRAY } from "./spray.ts";
import { STARS } from "./stars.ts";
import { STROKE } from "./stroke.ts";
import { STUDIO_LIGHT } from "./studio-light.ts";
import { SUN } from "./sun.ts";
import { WAVES } from "./waves.ts";

/** GLSL functions by name. The compiler puts in a shader the ones it calls, and what they call. */
export const LIBRARY: Readonly<Record<string, string>> = {
  ...AREA,
  ...HASH,
  ...COLOR,
  ...EDGE,
  ...CURVE,
  ...STROKE,
  ...FRAME,
  ...MEDIA,
  ...NOISE,
  ...CELLS,
  ...PYRAMID,
  ...SOFT,
  ...GRAIN,
  ...SKY,
  ...STARS,
  ...BEND,
  ...SUN,
  ...SHEET,
  ...MERGE,
  ...SPECTRUM,
  ...SPRAY,
  ...FLUTE,
  ...HEXAGON,
  ...LIGHT,
  ...MOSAIC,
  ...WAVES,
  ...GROUND,
  ...GLYPH,
  ...BLUE,
  ...INK,
  ...STUDIO_LIGHT,
  ...SCATTER,
};
