import { SIGNS } from "../glyphs/table.js";
/** Letters and marks, kept as bits: 8 dots wide and 12 tall. They are drawn in `glyphs/signs.txt`. */
export declare const GLYPH: {
    glyphDot: string;
    /**
     * How much ink there is in a place of the cell of a sign, 0 to 1 in each direction from its lower left corner. `pixel`
     * is the size of a pixel where the height of the cell is 1. The steps between dots are drawn as slopes.
     */
    glyph: string;
};
export type SignSet = keyof typeof SIGNS;
/**
 * The GLSL of a set: `$name(i)` is a sign of it, for `glyph`, and `$nameInk(i)` how much of its cell it covers. The
 * tones go from the least ink to the most.
 */
export declare function signsOf(set: SignSet, name: string): {
    count: number;
    glsl: string;
};
