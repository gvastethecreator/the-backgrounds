/**
 * Light on flat pieces: tiles, slats, facets. A piece looks at the viewer along z, and its normal says
 * how it leans. `sun` is the way to the light, of length 1.
 */
export declare const LIGHT: {
    /**
     * The normal of a piece that leans by `tilt`. Within `round` of its edge it turns towards `way`, the way
     * out, as a quarter of a circle does. `inside` is the distance to that edge.
     */
    pieceNormal: string;
    /** What a piece sends to the eye: in x the light on its face, 0 to 1, and in y the mirror of the sun, sharper with more gloss. */
    pieceLight: string;
};
