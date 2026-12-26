/**
 * For effects that redraw the picture in cells. A pass with `cell` writes the mean of each one in a
 * texel, and the final step only has to look for its own: `texelFetch($cells, ivec2(place), 0)`.
 *
 * `cell` is always the size of a cell in CSS pixels, and `count` the size of that small picture.
 */
export const CELLS = {
    /** From `uv` to cells: the whole part is the cell, and the rest the place in it. The grid is centered. */
    cellPlace: `vec2 cellPlace(vec2 uv, vec2 cell, vec2 count) {
    return (uv - .5) * uFrame / (cell * uPx) + .5 * count;
  }`,
    /** The way back. */
    cellUv: `vec2 cellUv(vec2 place, vec2 cell, vec2 count) {
    return (place - .5 * count) * cell * uPx / uFrame + .5;
  }`,
    /**
     * The mean light of the picture between two corners, in `uv`. Each read takes in four pixels, so
     * nothing is lost, neither a line nor a star, up to cells of 64 pixels of the screen.
     */
    meanLight: `vec4 meanLight(sampler2D picture, vec2 from, vec2 to) {
    from = clamp(from, 0., 1.);
    to = clamp(to, 0., 1.);
    ivec2 reads = clamp(ivec2(ceil((to - from) * vec2(textureSize(picture, 0)) * .5)), 1, 32);
    vec4 sum = vec4(0.);
    for (int i = 0; i < reads.x * reads.y; i++) {
      vec2 at = (vec2(i % reads.x, i / reads.x) + .5) / vec2(reads);
      sum += textureLod(picture, mix(from, to, at), 0.);
    }
    return sum / float(reads.x * reads.y);
  }`,
};
