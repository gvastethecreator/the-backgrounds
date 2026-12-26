import { SIGNS } from "../glyphs/table.ts";

/** Letters and marks, kept as bits: 8 dots wide and 12 tall. They are drawn in `glyphs/signs.txt`. */
export const GLYPH = {
  glyphDot: `float glyphDot(uvec3 sign, ivec2 at) {
    int i = clamp(at.y, 0, 11) * 8 + clamp(at.x, 0, 7);
    return float(sign[i >> 5] >> (i & 31) & 1u);
  }`,

  /**
   * How much ink there is in a place of the cell of a sign, 0 to 1 in each direction from its lower left corner. `pixel`
   * is the size of a pixel where the height of the cell is 1. The steps between dots are drawn as slopes.
   */
  glyph: `float glyph(uvec3 sign, vec2 place, float pixel) {
    vec2 at = place * vec2(8., 12.) - .5, from = floor(at), part = at - from;
    ivec2 dot = ivec2(from);
    float ink = mix(
      mix(glyphDot(sign, dot), glyphDot(sign, dot + ivec2(1, 0)), part.x),
      mix(glyphDot(sign, dot + ivec2(0, 1)), glyphDot(sign, dot + 1), part.x), part.y);
    return clamp((ink - .5) / min(12. * pixel, 1.) + .5, 0., 1.);
  }`,
};

export type SignSet = keyof typeof SIGNS;

const inkOf = (sign: string) =>
  [...sign].reduce((sum, digit) => sum + parseInt(digit, 16).toString(2).replaceAll("0", "").length, 0) / 96;

/** Three numbers of 32 bits, with the lowest row in the lowest bits of the first one. */
const bitsOf = (sign: string) =>
  `uvec3(${[0, 8, 16].map((at) => `0x${sign.slice(at, at + 8).match(/../g)!.toReversed().join("")}u`).join()})`;

/**
 * The GLSL of a set: `$name(i)` is a sign of it, for `glyph`, and `$nameInk(i)` how much of its cell it covers. The
 * tones go from the least ink to the most.
 */
export function signsOf(set: SignSet, name: string): { count: number; glsl: string } {
  const signs = SIGNS[set];
  const list = (type: string, items: string[]) => `${type}[${items.length}](${items.join()})`;
  return {
    count: signs.length,
    glsl: `uvec3 $${name}(int i) { return ${list("uvec3", signs.map(bitsOf))}[i]; }
    float $${name}Ink(int i) { return ${list("float", signs.map((sign) => inkOf(sign).toFixed(3)))}[i]; }`,
  };
}
