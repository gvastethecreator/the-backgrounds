/**
 * For effects that redraw the picture in cells. A pass with `cell` writes the mean of each one in a
 * texel, and the final step only has to look for its own: `texelFetch($cells, ivec2(place), 0)`.
 *
 * `cell` is always the size of a cell in CSS pixels, and `count` the size of that small picture.
 */
export declare const CELLS: {
    /** From `uv` to cells: the whole part is the cell, and the rest the place in it. The grid is centered. */
    cellPlace: string;
    /** The way back. */
    cellUv: string;
    /**
     * The mean light of the picture between two corners, in `uv`. Each read takes in four pixels, so
     * nothing is lost, neither a line nor a star, up to cells of 64 pixels of the screen.
     */
    meanLight: string;
};
