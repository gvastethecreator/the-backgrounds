/**
 * What a shiny thing sees around it in a photo studio, by formula: two soft boxes, a wall that darkens
 * upwards, a bright horizon and a floor. That is how the eye knows that something is metal, glass or satin, so
 * the shapes are few and plain, and bend with the surface.
 */
export declare const STUDIO_LIGHT: {
    /** A lit rectangle that hangs at `at`, of length 1, and looks at the middle. `size` is from its center to its sides. */
    softBox: string;
    /**
     * In x the room, 0 to 1; in y the large box, above and to the left, and in z a long thin one, to the right.
     * `way` is where the surface looks at, of length 1, with y up and z towards the eye. `turn` walks the
     * lights around it, and `blur` is how rough it is, from about .01 for a mirror to 1. Pass at least what a
     * pixel spans, or a thin reflection sparkles.
     */
    studioLight: string;
};
