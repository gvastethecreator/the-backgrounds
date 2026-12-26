/**
 * Round shapes that join as drops do, with no order and no cut. Add up all of a kind with `mergeAdd` and
 * then put that kind over the ones before with `mergeOver`. Each kind may join more or less.
 *
 * In the result, `m[0].xy` is the place inside of the shape, 1 at its edge; `m[0].z` the mean of its
 * square, larger than `dot(m[0].xy, m[0].xy)` where two meet; `m[1].x` its radius and `m[1].z` its
 * height, 0 at the edge. `join` is how near two have to be to join, in the unit of the radius.
 */
export declare const MERGE: {
    /** Nothing yet: where every sum starts, and what the first kind goes over. */
    mergeNone: string;
    /** Adds a shape. `s` is the place inside of it, 1 at its edge. */
    mergeAdd: string;
    /** Finishes a sum and joins it with what there was. */
    mergeOver: string;
};
