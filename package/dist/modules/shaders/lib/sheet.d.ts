export declare const SHEET: {
    /**
     * A thin sheet folded in depth and seen on edge: in x how much of it falls on the pixel, and in y from
     * which part of it, -1 to 1. Where it folds back there is more, and that is all its light.
     *
     * How much is exact and not sampled. The sheet is a chain of parabolas, and each one says with a square
     * root between which places it crosses the pixel. So a fold is as bright and sharp as a real one, at any
     * size and with no noise.
     *
     * `at` is the place along the sheet and across it, where at rest it goes from -1 to 1, and `scale` how
     * much each of them grows per unit of `pixel`. Four waves push it: how `tall`, how many radians `along`
     * and `across` it, and with which `phase`, which moves them. `blur` is the width of its sharpest edge,
     * in units of `at.y`. `fibers` are three phases of the threads that fold with it, and how much they show.
     */
    foldedSheet: string;
};
