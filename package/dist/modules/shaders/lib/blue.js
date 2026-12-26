import { BLUE_NOISE } from "../blue-noise/table.js";
const numbers = BLUE_NOISE.split(" ").map((text) => `${parseInt(text, 36)}u`);
export const BLUE = {
    /**
     * A threshold between 0 and 1 for each whole-number cell. The cells below any value are spread evenly, with no
     * clumps and no rows. It repeats after 32 cells.
     */
    blueNoise: `float blueNoise(vec2 cell) {
    const uint table[${numbers.length}] = uint[${numbers.length}](${numbers.join()});
    ivec2 at = ivec2(mod(cell, 32.));
    int i = at.y * 32 + at.x;
    return (float(table[i / 5] >> (i % 5) * 6 & 63u) + .5) / 64.;
  }`,
};
