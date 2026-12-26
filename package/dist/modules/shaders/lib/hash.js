export const HASH = {
    /**
     * 32 random bits. Our own: two odd multipliers join the coordinates and two rounds of shift and
     * multiply mix them. The constants come from a search for the least bias when one input bit changes.
     */
    hash: `uint hash(uvec2 p) {
    uint h = p.x * 0xdf8b268fu ^ (p.y << 16 | p.y >> 16) * 0xd00ddf43u;
    h = (h ^ h >> 15) * 0x1754dc91u;
    h = (h ^ h >> 13) * 0x1411e4b3u;
    return h ^ h >> 16;
  }`,
    /** 32 random bits for a whole-number cell, also a negative one. */
    hashCell: `uint hashCell(vec2 cell, uint seed) {
    return hash(uvec2(ivec2(cell)) + uvec2(seed, seed << 16 | seed >> 16));
  }`,
    /** Values in [0, 1) out of random bits: one of 24 bits, two of 16 or three of 10. */
    random1: `float random1(uint bits) { return float(bits >> 8) / 16777216.; }`,
    random2: `vec2 random2(uint bits) { return vec2(bits & 65535u, bits >> 16) / 65536.; }`,
    random3: `vec3 random3(uint bits) {
    return vec3(bits & 1023u, bits >> 10 & 1023u, bits >> 20 & 1023u) / 1024.;
  }`,
};
