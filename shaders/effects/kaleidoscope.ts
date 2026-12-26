import { choice, count, defineEffect, main, number, point } from "../../engine/contract.ts";

type Drawing = "tiles" | "rosette" | "mirror";

/**
 * From `p`, in short sides from the center, to the place of the one piece that all the others repeat. Each
 * piece meets its neighbors in a mirror, so there is no seam, and an odd number of them closes too.
 */
const FOLDS: Record<Drawing, string> = {
  // Any triangle has one corner of each of three kinds, and what is seen only depends on how near each one is.
  tiles: `
    float size = 1.1547005 / $segments;
    vec2 q = p / size + vec2(.5, .2886751);
    q = vec2(q.x - q.y * .5773503, q.y * 1.1547005);
    vec2 cell = floor(q), f = q - cell;
    vec3 near = vec3(1. - f.x - f.y, f);
    if (near.x < 0.) near = vec3(-near.x, 1. - f.yx);
    float kind = mod(cell.x - cell.y, 3.);
    near = kind < .5 ? near : kind < 1.5 ? near.zxy : near.yzx;
    return (vec2(near.y + .5 * near.z, .8660254 * near.z) - vec2(.5, .2886751)) * size;`,

  rosette: `
    float wedge = 6.2831853 / $segments, angle = atan(p.x, p.y + 1e-6);
    angle = abs(mod(angle + .5 * wedge, wedge) - .5 * wedge);
    return length(p) * vec2(sin(angle), cos(angle));`,

  mirror: `
    // As wide as the screen is that way. With an odd number, one of them is in the middle.
    float width = dot(abs(vec2(cos($rotation), sin($rotation))), uFrame) / $segments;
    float x = p.x + .5 * width * mod($segments, 2.);
    return vec2(width - abs(mod(x, 2. * width) - width) - .5 * width * mod($segments, 2.), p.y);`,
};

/** The picture between mirrors, which repeat one piece of it. */
export default defineEffect({
  label: "Kaleidoscope",
  about: "Mirrors that repeat a piece of the picture: as triangles, as a flower or as two equal halves.",
  version: 1,
  place: "warp",
  cost: "light",
  controls: {
    drawing: main(choice("Drawing", { tiles: "Triangles", rosette: "Rosette", mirror: "Mirror" }, "tiles")),
    segments: main(count("Segments", 3, 2, 16)),
    rotation: number("Rotation", { min: -180, max: 180, default: 0, unit: "°", step: 1 }),
    zoom: number("Zoom", { min: 0.5, max: 3, default: 0.7 }),
    center: point("Center", 66, 42),
  },
  variants: {
    tiles: { label: "Triangle Tiles", values: {} },
    rosette: { label: "Rosette", values: { drawing: "rosette", segments: 8, zoom: 1, center: [60, 42] } },
    half: { label: "Half Mirror", values: { drawing: "mirror", segments: 2, zoom: 1, center: [50, 50] } },
  },
  move: ({ drawing }) => `vec2 $fold(vec2 p) {${FOLDS[drawing]}
  }
  vec2 $move(vec2 uv) {
    // The mirrors turn, and the picture behind them stays.
    mat2 turn = mat2(cos($rotation), sin($rotation), -sin($rotation), cos($rotation));
    return $center + turn * $fold((uv - $center) * uFrame * turn) / $zoom / uFrame;
  }`,
});
