import { choice, defineBackground, main, number, palette } from "../../engine/contract.ts";

const VIEWS = {
  fbm: `vec2 n = fbm2(p, 5, .5, $seed(1), turn, foot);
    light = $colors(.5 + n.x) * (1. + n.y);`,
  // Where the slope is not the real one, it shines.
  slope: `vec3 n = noiseSlope(p, $seed(1), turn);
    float e = .01;
    vec2 real = vec2(
      noise2(p + vec2(e, 0.), $seed(1), turn).x - noise2(p - vec2(e, 0.), $seed(1), turn).x,
      noise2(p + vec2(0., e), $seed(1), turn).x - noise2(p - vec2(0., e), $seed(1), turn).x) / (2. * e);
    light = $colors(.5 + n.x) * .5 + 100. * max(length(n.yz - real) - .02, 0.);`,
  stir: `vec2 q = stir(p, 1., 4, $seed(1), turn, foot);
    light = mixOklab($colors(.5 + .5 * sin(3. * q.x)), vec3(luma($colors(.5))), .3);`,
  lines: `vec2 q = p - floor(p) - .5;
    float far = length(q) - .3 - .05 * sin(turn);
    light = $colors(edge(far, foot)) + line(far, .02, foot) + random3(hashCell(floor(p), $seed(1))) * .1;`,
} as const;

/** The functions of `shaders/lib/`, so that no piece is the first to find one broken. */
export default defineBackground({
  label: "Library",
  about: "Every function of the library, side by side.",
  family: "Test",
  version: 1,
  loop: 6,
  still: 1,
  controls: {
    view: main(
      choice("View", { fbm: "Fractal", slope: "Slope", stir: "Stir", lines: "Lines" }, "fbm"),
    ),
    scale: main(number("Scale", { min: 2, max: 12, default: 5 })),
    colors: palette("Colors", [
      [0, "#10131a"],
      [0.6, "#b4472e"],
      [1, "#ffe6c2"],
    ]),
  },
  variants: {
    fbm: { label: "Fractal", tone: "dark", values: {} },
    slope: { label: "Slope", tone: "dark", values: { view: "slope" } },
    stir: { label: "Stir", tone: "dark", values: { view: "stir" } },
    lines: { label: "Lines", tone: "light", values: { view: "lines" } },
  },
  glsl: ({ view }) => `vec4 $background(vec2 uv) {
    vec2 p = centered(uv) * $scale;
    float turn = 6.2831853 * uPhase, foot = uTexel * $scale;
    vec3 light;
    ${VIEWS[view]}
    return vec4(light, 1.);
  }`,
});
