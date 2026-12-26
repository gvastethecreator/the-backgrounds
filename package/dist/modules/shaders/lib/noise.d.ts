/**
 * Gradient noise, in [-1, 1] and mostly within ±0.5. Every random slope turns with `turn`, half of them
 * each way: whole turns per loop close the loop, and nothing slides.
 */
export declare const NOISE: {
    noiseCorner: string;
    /** Two noises for the price of one. */
    noise2: string;
    /** One noise in x, and its exact slope in y and z. */
    noiseSlope: string;
    /**
     * Two fractal noises. More octaves add detail, not contrast. Those finer than a pixel fade out:
     * `footprint` is the size of a pixel in units of `p`.
     */
    fbm2: string;
    /**
     * Moves `p` as whirls stir a liquid: colors stretch into threads and fold over, and never bunch up.
     * Two whirls of each size and then half as large. `amount` 0 to 2; around 1 the threads curl.
     */
    stir: string;
};
