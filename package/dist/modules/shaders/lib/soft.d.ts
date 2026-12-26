/**
 * Shapes that are born out of focus: how much of each one is left in a place after a Gaussian blur,
 * by formula, with no pass and no reads. The blur may change from one point to the next. Lengths in
 * short sides; `blur` is the usual sigma, and is never less than what a clean edge needs.
 */
export declare const SOFT: {
    /** A half plane. `inside` is the signed distance to its edge. */
    softEdge: string;
    /** What is nearer than `radius` to a line: exact for a long one, and flat on top of it. */
    softBand: string;
    /** A disc. When the blur is larger than it, it also pales. */
    softDisc: string;
    /** A bar with round ends that goes from `-reach` to `reach`. */
    softBar: string;
    /** An arch: half a disc around 0 on a wall that goes down `tall`. */
    softArch: string;
    /**
     * A point of light seen through an open lens: a disc of even light with a brighter rim. `q` is the
     * distance to its middle, 1 at the edge, and `blur` how much of the radius the edge takes.
     */
    bokeh: string;
};
