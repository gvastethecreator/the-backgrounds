/**
 * Waves on water: sines of many sizes that add up, each with its own way and speed. All that is said of
 * the surface is exact, so light can bend and shine on it. Longer ones run faster, as in deep water, and
 * each one gives whole turns per loop.
 */
export declare const WAVES: {
    /**
     * Wave `i` of a train of `count`: in xy its radians per unit of length, towards where it runs, and in z
     * its phase now, so its height is the sine of `dot(wave.xy, p) + wave.z`. `sizes` are the longest and
     * the shortest. They run towards the angle `way`, up to `spread` radians to each side. `pace` is the
     * turns per loop of one of length 1.
     */
    waveOf: string;
    /**
     * The whole train at `p`: in x its height and in yz its slope, of 1 in root mean square. Waves finer than
     * the pixel do not sparkle: they go, and w says how much of the square of the slope went with them, 0 to
     * 1, for a wider and paler shine. `right` and `up` are how far `p` moves from a pixel to the next.
     */
    waves: string;
};
