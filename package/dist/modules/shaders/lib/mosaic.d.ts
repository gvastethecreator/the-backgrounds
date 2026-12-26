/**
 * Irregular pieces that fill the plane: which one a place is in, how far its border is and what is on the
 * other side. A piece is what is nearest to its point, and there is a cell of side 1 for each large piece.
 *
 * Near `crowd.xy` the cells break into smaller pieces: `crowd.z` is how far that reaches and `crowd.w` how
 * much, 0 to 1. With `vec4(0)` there is one piece in each cell. `jitter` 0 is a grid and 1 is free.
 *
 * The `id` of a piece is its cell, and in the decimals of x which part of it. It is exact in a 16-bit image
 * up to 64 cells from 0, so a pass with `once` can keep it.
 */
export declare const MOSAIC: {
    /** Pieces on each side of a cell, 1 to 4. */
    mosaicSplit: string;
    mosaicBits: string;
    /** The point of a piece. */
    mosaicPoint: string;
    /** The piece that p is in. */
    mosaicPiece: string;
    /**
     * The border of the piece id as seen from p: x is the distance to it, y the angle of the way there, and
     * zw the piece behind. With round above 0 the corners are round, and outside of them x is negative.
     */
    mosaicBorder: string;
};
