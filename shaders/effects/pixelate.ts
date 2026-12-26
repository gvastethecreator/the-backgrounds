import { choice, defineEffect, main, number, percent } from "../../engine/contract.ts";

type Shape = "square" | "circle" | "hexagon" | "glass";

/** Hexagons one unit wide: the height of a row, and how far each one is from being under the last. */
const ROW = 0.8660254;
const SHIFT = "float $shift(float row) { return mod(row, 2.) * .5 - .25; }";

const cellOf = (shape: Shape) => (shape === "hexagon" ? `vec2($size, $size * ${ROW})` : "vec2($size)");

/**
 * From `place`, in cells, each shape finds its `mean` light, how far `inside` its border it is and
 * the way `outwards`, both in cells.
 */
const SHAPES: Record<Shape, string> = {
  square: `
    vec2 index = floor(place), local = place - index - .5, far = abs(local);
    vec4 mean = $cell(index);
    float inside = .5 - max(far.x, far.y);
    vec2 outwards = far.x > far.y ? vec2(sign(local.x), 0.) : vec2(0., sign(local.y));`,

  circle: `
    vec2 index = floor(place), local = place - index - .5;
    vec4 mean = $cell(index);
    float inside = .5 - length(local);
    vec2 outwards = local / max(length(local), 1e-4);`,

  hexagon: `
    vec2 local = vec2(9.), center = vec2(0.);
    for (int i = -1; i < 2; i++) {
      float row = floor(place.y) + float(i);
      vec2 other = vec2(floor(place.x - $shift(row)) + .5 + $shift(row), row + .5);
      vec2 to = (place - other) * vec2(1., ${ROW});
      if (dot(to, to) < dot(local, local)) { local = to; center = other; }
    }
    vec3 far = vec3(local.x, dot(local, vec2(.5, ${ROW})), dot(local, vec2(-.5, ${ROW})));
    vec3 size = abs(far);
    float most = max(size.x, max(size.y, size.z));
    vec2 outwards = size.x == most ? vec2(sign(far.x), 0.)
      : size.y == most ? vec2(.5, ${ROW}) * sign(far.y) : vec2(-.5, ${ROW}) * sign(far.z);
    float inside = .5 - most;
    vec2 beyond = center + outwards / vec2(1., ${ROW});
    vec4 mean = $cell(vec2(center.x - $shift(floor(center.y)), center.y));
    vec4 other = $cell(vec2(beyond.x - $shift(floor(beyond.y)), beyond.y));`,

  // A brick bends more the nearer to its border, and the light inside is spread out.
  glass: `
    vec2 index = floor(place), local = place - index - .5, q = abs(local) - .38;
    float inside = .12 - length(max(q, 0.)) - min(max(q.x, q.y), 0.);
    vec2 outwards = q.x > 0. && q.y > 0. ? normalize(q) * sign(local)
      : q.x > q.y ? vec2(sign(local.x), 0.) : vec2(0., sign(local.y));
    vec2 seen = index + .5 + local * (.7 + 5. * dot(local, local));
    vec4 mean = mix(texture($picture, mirror(cellUv(seen, cell, count))), $cell(index), .4);`,
};

/** The picture in large pixels, each one with the mean light of what it covers. */
export default defineEffect({
  label: "Pixelate",
  about: "A mosaic of large squares, circles, hexagons or glass bricks.",
  version: 3,
  place: "style",
  cost: "light",
  controls: {
    size: main(number("Size", { unit: "px", min: 4, max: 64, default: 12, step: 1 })),
    shape: main(
      choice(
        "Shape",
        { square: "Square", circle: "Circle", hexagon: "Hexagon", glass: "Glass brick" },
        "square",
      ),
    ),
    gap: percent("Gap", 0, 40),
    relief: number("Relief", { min: 0, max: 1, default: 0 }),
  },
  variants: {
    clean: { label: "Clean Pixels", values: {} },
    led: { label: "LED Wall", values: { size: 10, shape: "circle", gap: 15 } },
    honeycomb: { label: "Honeycomb", values: { size: 28, shape: "hexagon", gap: 6, relief: 0.5 } },
    bricks: { label: "Glass Bricks", values: { size: 56, shape: "glass", gap: 4, relief: 0.4 } },
  },
  passes: [
    {
      name: "cells",
      cell: ({ size, shape }) => [size, shape === "hexagon" ? size * ROW : size],
      reads: { picture: "input" },
      glsl: ({ shape }) => `${shape === "hexagon" ? SHIFT : ""}
      vec4 $main(vec2 uv) {
        vec2 cell = ${cellOf(shape)}, corner = floor(uv * uSize);
        ${shape === "hexagon" ? "corner.x += $shift(corner.y);" : ""}
        return meanLight($picture, cellUv(corner, cell, uSize), cellUv(corner + 1., cell, uSize));
      }`,
    },
  ],
  reads: { cells: "cells", picture: "input" },
  glsl: ({ shape }) => `${shape === "hexagon" ? SHIFT : ""}
  vec4 $cell(vec2 index) {
    return texelFetch($cells, clamp(ivec2(floor(index)), ivec2(0), textureSize($cells, 0) - 1), 0);
  }
  /** The light of a cell in its part of the pixel, \`all\`, of which only \`open\` is not gap. */
  vec4 $part(vec4 mean, float shade, float all, float open) {
    vec3 light = mean.rgb * (1. + (shade > 0. ? 1.2 : .7) * shade);
    // The gaps are dark, less in what is light, and the rest gives back what they take while it has room for more.
    float gap = mix(.12, .78, min(luma(mean.rgb), 1.)), lit = mix(gap, 1., ${shape === "circle" ? ".7854 * " : ""}(1. - $gap) * (1. - $gap));
    float room = 1. - min(max(mean.r, max(mean.g, mean.b)), 1.);
    light *= 1. + (1. / lit - 1.) * room * room;
    return vec4(light * mix(open, all, gap), mean.a * all);
  }
  vec4 $effect(vec4 color, vec2 uv) {
    vec2 cell = ${cellOf(shape)}, count = vec2(textureSize($cells, 0));
    vec2 place = cellPlace(uv, cell, count);
    float pixel = uTexel / ($size * uPx);
    ${SHAPES[shape]}
    // Light falls from above, a little from the left.
    float shade = dot(outwards, vec2(-.45, .9)) * ramp(inside, .22, 0.);
    shade *= ${shape === "glass" ? "(.35 + .65 * $relief)" : "$relief"};
    float open = edge(inside - .5 * $gap, pixel);
    ${shape === "hexagon"
      ? `// Its border is not straight: there a pixel has a part of both, and what looks to the light in one turns away from it in the other.
    float all = edge(inside, pixel);
    return $part(mean, shade, all, open) + $part(other, -shade, 1. - all, edge(-inside - .5 * $gap, pixel));`
      : "return $part(mean, shade, 1., open);"}
  }`,
});
