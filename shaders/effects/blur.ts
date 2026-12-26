import { choice, defineEffect, main, number, percent, point } from "../../engine/contract.ts";
import { type Area, areaOf } from "../lib/area.ts";
import { shrinking, SIX, SOFTENED } from "../lib/pyramid.ts";

type Mode = "soft" | "lens" | "line" | "zoom" | "spin";

/** From where the light of a place comes when the picture moves. */
const PATHS: Partial<Record<Mode, string>> = {
  line: "p + run * vec2(cos($angle), sin($angle))",
  zoom: "(p - middle) * exp(2. * run) + middle",
  spin: "(p - middle) * mat2(cos(2. * run), sin(2. * run), -sin(2. * run), cos(2. * run)) + middle",
};

const MEAN = "return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize);";

/** The first pass, and the one that blurs. `$radius` always means how far a light half a short side from the center gets. */
function smear(path: string, area: string) {
  const run = `vec2 $path(vec2 uv, float run) {
    vec2 p = centered(uv), middle = centered($center);
    return mirror((${path}) / uFrame + .5);
  }`;
  return {
    first: MEAN,
    // 24 reads here and 6 more between each two of them, so that no copy can be counted.
    far: `${area}${run}
    vec4 $main(vec2 uv) {
      float radius = $radius * $here(uv);
      vec4 sum = vec4(0.);
      for (int i = 0; i < 24; i++) {
        float t = (float(i) + .5) / 12. - 1.;
        sum += (1. - t * t) * texture($size0, $path(uv, radius * t));
      }
      return sum / 16.0139;
    }`,
    last: `${area}${run}
    vec4 $blurred(vec2 uv, float radius) {
      vec4 sum = vec4(0.);
      for (int i = 0; i < 6; i++) sum += texture($far, $path(uv, radius * (float(i) - 2.5) / 72.));
      return sum / 6.;
    }`,
  };
}

const soft = (area: string) => ({
  first: MEAN,
  far: `${area}${SOFTENED}
  vec4 $main(vec2 uv) { return $softened(uv, $radius * $here(uv)); }`,
  last: `${area}vec4 $blurred(vec2 uv, float radius) { return spread($far, uv); }`,
});

/**
 * Out of focus each light is a disc. For it to be seen, what is bright weighs as much as it did before
 * the screen flattened it, and goes back to its place at the end: a plain color stays as it was.
 */
const lens = (area: string) => ({
  first: `vec4 light = meanLight($picture, uv - .5 / uSize, uv + .5 / uSize);
    return vec4(light.rgb / (1. - .92 * min(luma(light.rgb), 1.)), light.a);`,
  far: `${area}
  vec4 $one(int i, vec2 uv) {
    return i < 1 ? texture($size0, uv) : i < 2 ? texture($size1, uv) : i < 3 ? texture($size2, uv)
      : i < 4 ? texture($size3, uv) : texture($size4, uv);
  }
  vec4 $main(vec2 uv) {
    float radius = $radius * $here(uv);
    // Each read takes in the way to the next one.
    float at = clamp(log2(radius * 540. * .25), 0., 3.);
    int i = int(min(at, 2.));
    // Three rings of 6, 12 and 18, so that the edge comes out round.
    vec4 sum = .8 * mix($one(i, uv), $one(i + 1, uv), at - float(i));
    float total = .8;
    for (int j = 0; j < 36; j++) {
      float ring = j < 6 ? 1. : j < 18 ? 2. : 3., angle = (float(j) + .5 * ring) * 1.04719755 / ring;
      vec2 to = mirror(uv + radius * ring / 3. * vec2(cos(angle), sin(angle)) / uFrame);
      // The rim of a real one gathers a little more.
      float weight = .8 + .15 * ring;
      sum += weight * mix($one(i, to), $one(i + 1, to), at - float(i));
      total += weight;
    }
    return sum / total;
  }`,
  // Between the reads of before, or the disc would be a flower.
  last: `${area}
  vec4 $blurred(vec2 uv, float radius) {
    vec4 sum = vec4(0.);
    for (int i = 0; i < 12; i++) {
      float far = sqrt((float(i) + .5) / 12.), angle = 2.3999632 * float(i);
      sum += texture($far, mirror(uv + .2 * radius * far * vec2(cos(angle), sin(angle)) / uFrame));
    }
    sum /= 12.;
    return vec4(sum.rgb / (1. + .92 * luma(sum.rgb)), sum.a);
  }`,
});

type Chosen = { mode: Mode; area: Area };
const partsOf = ({ mode, area }: Chosen) => {
  const path = PATHS[mode];
  return path ? smear(path, areaOf(area)) : mode === "lens" ? lens(areaOf(area)) : soft(areaOf(area));
};

const controls = {
  mode: choice(
    "Mode",
    { soft: "Soft", lens: "Lens", line: "Directional", zoom: "Zoom", spin: "Spin" },
    "soft",
  ),
  radius: main(number("Radius", { min: 0, max: 12, default: 4, unit: "%", step: 0.1 })),
  angle: number("Angle", { min: 0, max: 180, default: 0, unit: "°", step: 1 }),
  area: main(
    choice(
      "Area",
      {
        full: "Everything", left: "Left", right: "Right", top: "Top", bottom: "Bottom",
        center: "Around a point", edges: "Away from a point",
      },
      "full",
    ),
  ),
  center: point("Center", 50, 50),
  size: percent("Area size", 60, 200, 0),
  softness: percent("Area softness", 80, 200, 5),
};

/** A picture that loses its focus: as a frosted glass, as a lens or as something that moves. */
export default defineEffect({
  label: "Blur",
  about: "Puts the picture out of focus, all of it or only one side, or smears it as if it moved.",
  version: 1,
  place: "focus",
  cost: "medium",
  controls,
  variants: {
    frosted: { label: "Frosted", values: {} },
    side: { label: "Text Side", values: { radius: 9, area: "left", size: 60, softness: 100 } },
    bokeh: { label: "Bokeh", values: { mode: "lens", radius: 5 } },
    rush: {
      label: "Rush",
      values: { mode: "zoom", radius: 9, area: "edges", center: [65, 50], size: 20, softness: 70 },
    },
    drift: { label: "Drift", values: { mode: "line", radius: 11, angle: 24 } },
  },
  passes: [
    ...shrinking<typeof controls>({
      levels: 6,
      first: (choices) => `vec4 $main(vec2 uv) { ${partsOf(choices).first} }`,
    }),
    {
      name: "far",
      size: 540,
      reads: SIX,
      glsl: (choices) => partsOf(choices).far,
    },
  ],
  reads: { far: "far" },
  glsl: (choices) => `${partsOf(choices).last}
  vec4 $effect(vec4 color, vec2 uv) {
    float radius = $radius * $here(uv);
    return radius > 0. ? mix(color, $blurred(uv, radius), ramp(radius, 0., .006)) : color;
  }`,
});
