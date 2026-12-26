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
export const MOSAIC = {
    /** Pieces on each side of a cell, 1 to 4. */
    mosaicSplit: `float mosaicSplit(vec2 cell, uint seed, vec4 crowd) {
    if (crowd.w <= 0.) return 1.;
    vec2 from = (cell + .5 - crowd.xy) / crowd.z;
    float chance = random1(hashCell(cell, seed + 77u));
    return 1. + floor(clamp(crowd.w * (3.4 * exp(-dot(from, from)) + 1.3 * chance * chance), 0., 3.));
  }`,
    mosaicBits: `uint mosaicBits(vec2 id, uint seed) {
    vec2 cell = floor(id);
    return hash(uvec2(hashCell(cell, seed), uint((id.x - cell.x) * 32. + .5)));
  }`,
    /** The point of a piece. */
    mosaicPoint: `vec2 mosaicPoint(vec2 id, float split, uint seed, float jitter) {
    vec2 cell = floor(id);
    float part = floor((id.x - cell.x) * 32. + .5), row = floor(part / split);
    return cell + (vec2(part - row * split, row) + .5 + .9 * jitter * (random2(mosaicBits(id, seed)) - .5)) / split;
  }`,
    /** The piece that p is in. */
    mosaicPiece: `vec2 mosaicPiece(vec2 p, uint seed, float jitter, vec4 crowd) {
    vec2 base = floor(p - .5), found = base;
    float nearest = 99.;
    for (int k = 0; k < 16; k++) {
      vec2 cell = base + vec2(k & 3, k >> 2) - 1.;
      float split = mosaicSplit(cell, seed, crowd);
      for (float part = 0.; part < split * split; part++) {
        vec2 id = cell + vec2(part / 32., 0.), to = mosaicPoint(id, split, seed, jitter) - p;
        float far = dot(to, to);
        if (far < nearest) { nearest = far; found = id; }
      }
    }
    return found;
  }`,
    /**
     * The border of the piece id as seen from p: x is the distance to it, y the angle of the way there, and
     * zw the piece behind. With round above 0 the corners are round, and outside of them x is negative.
     */
    mosaicBorder: `vec4 mosaicBorder(vec2 p, vec2 id, uint seed, float jitter, vec4 crowd, float round) {
    vec2 base = floor(p - .5), own = mosaicPoint(id, mosaicSplit(floor(id), seed, crowd), seed, jitter) - p, way = vec2(0.), ways = way, other = id;
    float nearest = 99., sum = 0.;
    for (int k = 0; k < 36; k++) {
      vec2 cell = base + vec2(k % 6, k / 6) - 2.;
      float split = mosaicSplit(cell, seed, crowd);
      for (float part = 0.; part < split * split; part++) {
        vec2 next = cell + vec2(part / 32., 0.);
        if (next == id) continue;
        vec2 to = mosaicPoint(next, split, seed, jitter) - p, across = normalize(to - own);
        float far = .5 * dot(to + own, across), weight = exp(-far / max(round, 1e-3));
        sum += weight;
        ways += weight * across;
        if (far < nearest) { nearest = far; way = across; other = next; }
      }
    }
    if (round > 0.) { nearest = -round * log(max(sum, 1e-30)); way = ways; }
    return vec4(nearest, atan(way.y, way.x), other);
  }`,
};
