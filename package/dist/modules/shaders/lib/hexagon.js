/** Regular hexagons one unit wide, with a corner up. */
export const HEXAGON = {
    /** The hexagon that p is in: xy is the way from its center to p, and zw the center. */
    hexagon: `vec4 hexagon(vec2 p) {
    const vec2 grid = vec2(1., 1.7320508);
    vec2 even = floor(p / grid + .5) * grid, odd = (floor(p / grid) + .5) * grid;
    vec2 a = p - even, b = p - odd;
    return dot(a, a) < dot(b, b) ? vec4(a, even) : vec4(b, odd);
  }`,
    /** From a center to two whole numbers, for `hashCell`. Half steps count, so x and y are both even or both odd. */
    hexagonId: `vec2 hexagonId(vec2 center) { return floor(center * vec2(2., 1.1547005) + .5); }`,
    /** The border seen from inside: x is the distance to it, and yz the way to the nearest side. With that way, `center + way` is the neighbor. */
    hexagonBorder: `vec3 hexagonBorder(vec2 local) {
    vec3 far = vec3(local.x, dot(local, vec2(.5, .8660254)), dot(local, vec2(-.5, .8660254))), size = abs(far);
    if (size.x >= size.y && size.x >= size.z) return vec3(.5 - size.x, far.x < 0. ? -1. : 1., 0.);
    return size.y >= size.z
      ? vec3(.5 - size.y, vec2(.5, .8660254) * (far.y < 0. ? -1. : 1.))
      : vec3(.5 - size.z, vec2(-.5, .8660254) * (far.z < 0. ? -1. : 1.));
  }`,
};
