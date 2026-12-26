import { AREA } from "./area.js";
import { BEND } from "./bend.js";
import { BLUE } from "./blue.js";
import { CELLS } from "./cells.js";
import { COLOR } from "./color.js";
import { CURVE } from "./curve.js";
import { EDGE } from "./edge.js";
import { FLUTE } from "./flute.js";
import { FRAME } from "./frame.js";
import { GLYPH } from "./glyph.js";
import { GRAIN } from "./grain.js";
import { GROUND } from "./ground.js";
import { HASH } from "./hash.js";
import { HEXAGON } from "./hexagon.js";
import { INK } from "./ink.js";
import { LIGHT } from "./light.js";
import { MEDIA } from "./media.js";
import { MERGE } from "./merge.js";
import { MOSAIC } from "./mosaic.js";
import { NOISE } from "./noise.js";
import { PYRAMID } from "./pyramid.js";
import { SCATTER } from "./scatter.js";
import { SHEET } from "./sheet.js";
import { SKY } from "./sky.js";
import { SOFT } from "./soft.js";
import { SPECTRUM } from "./spectrum.js";
import { SPRAY } from "./spray.js";
import { STARS } from "./stars.js";
import { STROKE } from "./stroke.js";
import { STUDIO_LIGHT } from "./studio-light.js";
import { SUN } from "./sun.js";
import { WAVES } from "./waves.js";
/** GLSL functions by name. The compiler puts in a shader the ones it calls, and what they call. */
export const LIBRARY = {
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
