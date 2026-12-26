/**
 * Round shapes that join as drops do, with no order and no cut. Add up all of a kind with `mergeAdd` and
 * then put that kind over the ones before with `mergeOver`. Each kind may join more or less.
 *
 * In the result, `m[0].xy` is the place inside of the shape, 1 at its edge; `m[0].z` the mean of its
 * square, larger than `dot(m[0].xy, m[0].xy)` where two meet; `m[1].x` its radius and `m[1].z` its
 * height, 0 at the edge. `join` is how near two have to be to join, in the unit of the radius.
 */
export const MERGE = {
    /** Nothing yet: where every sum starts, and what the first kind goes over. */
    mergeNone: `mat2x3 mergeNone() { return mat2x3(0., 0., 0., 0., 1e-12, -1.); }`,
    /** Adds a shape. `s` is the place inside of it, 1 at its edge. */
    mergeAdd: `void mergeAdd(inout mat2x3 sum, vec2 s, float radius, float join) {
    if (radius < 4e-4) return;
    float far = dot(s, s);
    sum += mat2x3(s, far, radius, 1., 0.) * exp(clamp(radius * (1. - far) / join, -30., 30.));
  }`,
    /** Finishes a sum and joins it with what there was. */
    mergeOver: `mat2x3 mergeOver(mat2x3 under, mat2x3 sum, float join) {
    float height = join * log(sum[1].y), part = clamp(.5 + .5 * (under[1].z - height) / join, 0., 1.);
    sum /= sum[1].y;
    sum[1].z = height;
    under = under * part + sum * (1. - part);
    under[1].z += join * part * (1. - part);
    return under;
  }`,
};
