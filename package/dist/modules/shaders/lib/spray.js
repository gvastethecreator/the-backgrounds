export const SPRAY = {
    /**
     * Drops of paint, up to one in each cell of a turned grid: in x how much one covers the pixel, and in y
     * its own chance, -1 to 1, to say how far it flew or its tone. `g` and `size`, the one of a cell, in CSS
     * pixels. `big` is the radius of the largest, up to .5 of the cell, and `many` how many cells have one.
     */
    spray: `vec2 spray(vec2 g, float size, float big, float many, uint seed) {
    g = mat2(.8, .6, -.6, .8) * g / size;
    vec2 cell = floor(g), local = g - cell;
    uint bits = hashCell(cell, seed);
    vec3 dice = random3(bits);
    float radius = big * (.35 + .65 * dice.z * dice.z);
    vec2 middle = mix(vec2(radius), vec2(1. - radius), dice.xy), more = random2(hash(uvec2(bits, 5)));
    return vec2(edge(radius - length(local - middle), uTexel / (uPx * size)) * step(more.x, many), 2. * more.y - 1.);
  }`,
};
