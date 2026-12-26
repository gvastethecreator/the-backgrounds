import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * What rises under the dots. Each one fills `h`, the height from 0 to 1, and `slope`, how fast it changes.
 * `q` is the way from the focus, `k` the turns of a wave in a short side, and `drift` a slow noise that bends it.
 */
const FORMS = {
    // Long crests that come in from one side, sharp on top and wide below.
    swell: `
    const vec2 dir = vec2(-.53, .85), cross = vec2(-.93, -.36);
    vec3 drift = noiseSlope(q * 1.15, $seed(1), turn), other = noiseSlope(q * .8 + 5., $seed(2), -turn);
    float at = dot(q, dir) * k + 3.4 * drift.x - turn, more = dot(q, cross) * k * .62 + 3. * other.x - turn + 1.;
    vec2 climb = dir * k + 3.4 * drift.yz, across = cross * k * .62 + 3. * other.yz;
    float crest = exp(1.7 * (sin(at) - 1.)), low = .24 * exp(1.2 * (sin(more) - 1.));
    float h = crest * .8 + low;
    vec2 slope = crest * .8 * 1.7 * cos(at) * climb + low * 1.2 * cos(more) * across;`,
    // Round hills that swell and sink where they are.
    hills: `
    vec3 big = noiseSlope(q * k * .2, $seed(1), turn), small = noiseSlope(q * k * .43 + 5., $seed(2), turn);
    float sum = 2.5 * big.x + .8 * small.x + .1, h = .5 + .5 * tanh(1.5 * sum);
    vec2 slope = .75 * (1. - (2. * h - 1.) * (2. * h - 1.)) * k * (.5 * big.yz + .344 * small.yz);`,
    // Rings that leave the focus.
    rings: `
    float far = sqrt(dot(q, q) + .003);
    vec3 drift = noiseSlope(q * 1.3, $seed(1), turn);
    float at = far * k + 1.5 * drift.x - turn;
    float crest = exp(1.5 * (sin(at) - 1.)), h = crest;
    vec2 slope = crest * 1.5 * cos(at) * (q / far * k + 1.5 * drift.yz);`,
};
/** How much of a mark covers the place `at`, from its middle and in short sides, when it is `r` large. `bend` is its slope. */
const SHAPES = {
    dot: `float drawn = max(r, uTexel);
    return ramp(length(at) - drawn, .9 * uTexel, -.9 * uTexel) * r * r / (drawn * drawn);`,
    plus: `vec2 way = vec2(cos(.8 * tone), sin(.8 * tone)), a = abs(vec2(dot(at, way), dot(at, vec2(-way.y, way.x))));
    float wide = .42 * r;
    return max(line(a.x, wide, uTexel) * edge(r - a.y, uTexel), line(a.y, wide, uTexel) * edge(r - a.x, uTexel)) * min(r / uTexel, 1.);`,
    dash: `float lean = .5 + 1.9 * bend.x / (1. + abs(bend.x)) + .9 * bend.y / (1. + abs(bend.y));
    vec2 way = vec2(sin(lean), cos(lean)) * r * 1.5;
    return line(stroke(at, -way, way), .62 * r, uTexel) * min(r / uTexel, 1.);`,
};
/**
 * Fine dots laid on a cloth that a slow wave lifts. The cloth is seen a little from the front, so what rises
 * moves up in the picture: the rows open on the near face of a crest and close behind it, and that is what
 * shows the wave. Only the height moves, so the dot of a place is found along its own column.
 */
export default defineBackground({
    label: "Dot Field",
    about: "A field of fine dots, crosses or dashes that swell and brighten as a slow wave lifts them.",
    family: "Line",
    version: 1,
    loop: 24,
    still: 10,
    controls: {
        form: main(choice("Wave", { swell: "Swell", hills: "Hills", rings: "Rings" }, "swell")),
        focus: point("Focus", 74, 46),
        spacing: main(number("Spacing", { min: 6, max: 60, default: 10, unit: "px", step: 0.5 })),
        size: number("Dot size", { min: 5, max: 100, default: 64, unit: "%", step: 1 }),
        height: main(percent("Wave height", 85)),
        scale: number("Wave scale", { min: 20, max: 200, default: 115, unit: "%", step: 1 }),
        shape: choice("Shape", { dot: "Dot", plus: "Plus", dash: "Dash" }, "dot"),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#07080c"], [0.35, "#39415a"], [0.7, "#a9b6d8"], [1, "#fff6e6"]]),
    },
    variants: {
        night: { label: "Night Relief", tone: "dark", values: {} },
        paper: {
            label: "Paper Dots",
            tone: "light",
            seed: 2,
            values: {
                form: "hills", spacing: 8, size: 70, scale: 120, height: 100,
                colors: [[0, "#f4f1ea"], [0.35, "#c9c3b8"], [0.7, "#5b5750"], [1, "#16150f"]],
            },
        },
        plus: {
            label: "Plus Signs",
            tone: "light",
            values: {
                form: "rings", focus: [90, 12], shape: "plus", spacing: 20, size: 76, scale: 120, height: 95,
                colors: [[0, "#e9ecf0"], [0.35, "#b4bcc9"], [0.7, "#4b5a78"], [1, "#ff4a1c"]],
            },
        },
        reeds: {
            label: "Reeds",
            tone: "dark",
            seed: 3,
            values: {
                form: "hills", shape: "dash", spacing: 15, size: 66, scale: 110, height: 60,
                colors: [[0, "#0d0b08"], [0.35, "#4d3a22"], [0.7, "#d99a4a"], [1, "#fff0cf"]],
            },
        },
        drop: {
            label: "Drum Skin",
            tone: "dark",
            values: {
                form: "rings", spacing: 14, size: 82, scale: 55, height: 70,
                colors: [[0, "#160a2b"], [0.35, "#5a2069"], [0.7, "#ff5f57"], [1, "#ffe3a8"]],
            },
        },
    },
    glsl: ({ form, shape }) => `
  /** The cloth at a place: x is its height, 0 to 1, and yz its slope. Flat far from the focus. */
  vec3 $cloth(vec2 p) {
    float turn = 6.2831853 * (uPhase + .5 * uScroll), k = 6.2831853 / (.8 * $scale);
    vec2 q = p - centered($focus), hand = p - centered(uPointer.xy);
    ${FORMS[form]}
    float calm = exp(-1.25 * dot(q, q)), push = .7 * $pointer * uPointer.z * exp(-dot(hand, hand) / .05);
    slope = slope * calm - 2.5 * q * h * calm;
    h *= calm;
    // The hand lifts what is low more than what is already high.
    slope = slope * (1. - push) - (1. - h) * push * hand / .025;
    return vec3(h + (1. - h) * push, slope);
  }

  /** How much light a place takes, 0 to 1: a little for its height and more on the face that looks at the sun. */
  float $tone(float h, vec2 bend) {
    return clamp(h * (.25 + .5 * h) + 1.5 * dot(bend, vec2(.5, -.75)), 0., 1.);
  }

  float $mark(vec2 at, float r, float tone, vec2 bend) {
    ${SHAPES[shape]}
  }

  vec4 $background(vec2 uv) {
    // As tall as it can be with the rows still in order.
    float tall = .15 * $height * $scale, space = $spacing * uPx;
    vec2 p = centered(uv), grid = space * vec2(${shape === "plus" ? "1., 1." : ".8660254, 1."}), base = p;
    vec3 cloth;
    for (int i = 0; i < 4; i++) {
      cloth = $cloth(base);
      base.y -= clamp((base.y + tall * cloth.x - p.y) / max(1. + tall * cloth.z, .25), -.12, .12);
    }

    vec3 ground = $colors(0.), color = mix(ground, $colors(.35), .3 * $tone(cloth.x, tall * cloth.yz));
    float column = floor(p.x / grid.x);
    for (int i = 0; i < 4; i++) {
      float x = column + float(i & 1), shift = ${shape === "plus" ? "0." : ".5 * mod(x, 2.)"};
      float y = floor(base.y / grid.y - shift) + float(i >> 1) + shift;
      vec2 own = vec2(x, y) * grid;
      vec3 here = $cloth(own);
      float open = 1. + tall * here.z;
      vec2 bend = tall * here.yz;
      float tone = $tone(here.x, bend);
      float r = .5 * space * $size * (.3 + .7 * ramp(tone, 0., .75));
      vec2 at = p - own - vec2(0., tall * here.x);
      at.y /= clamp(open, .55, 1.25);
      color = mix(color, $colors(.24 + .76 * tone), $mark(at, r, tone, bend));
    }
    return vec4(color, 1.);
  }`,
});
