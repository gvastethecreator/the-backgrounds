import { choice, count, defineBackground, main, palette, percent } from "../../engine/contract.js";
/**
 * Where a point is, `at`, from 0 to 1 as `uv`, and how it stretches, `wide`. `part` goes from 0 in the
 * first color to 1 in the last one, and `dice` and `more` are random.
 */
const ARRANGEMENTS = {
    // Steps of an even sequence: anywhere, but never two in one place.
    scattered: `
    at = fract(vec2(.7549, .5698) * float(i + 1) + random2($seed(2))) * 1.1 - .05;
    wide = vec2(1.);`,
    // From the corner on the upper left, where the first color is, to the one below on the right.
    corner: `
    at = vec2(-.05, 1.05) + vec2(1.1, -1.1) * pow(part, .55) + (dice.xy - .5) * .5 * (1. - part);
    wide = vec2(1.25 - .55 * part);`,
    // One on top of another, as the colors of the sky.
    horizon: `
    at = vec2(dice.x, 1.02 - .98 * part + .12 * (dice.y - .5));
    wide = vec2(2.6 + 2. * more.x, .5);`,
};
/**
 * A few points of color that melt into each other, with no edge anywhere. What is mixed is the colors
 * and not a place in the palette, so between two of them there is never a third one.
 *
 * The mix is in OKLab, with soft weights over whirls, which do not bunch the colors up.
 */
export default defineBackground({
    label: "Mesh Gradient",
    about: "Large soft areas of color that melt into each other and drift, like a blurred sunset.",
    family: "Color",
    version: 1,
    loop: 40,
    still: 6,
    controls: {
        arrangement: main(choice("Arrangement", { scattered: "Scattered", corner: "Corner", horizon: "Horizon" }, "scattered")),
        points: count("Points", 5, 3, 8),
        softness: main(percent("Softness", 60)),
        swirl: main(percent("Swirl", 54)),
        drift: percent("Drift", 15, 40),
        variety: percent("Size variety", 50),
        grain: percent("Grain", 20),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#3a0d22"],
            [0.25, "#c4233a"],
            [0.5, "#ff6a30"],
            [0.75, "#ffb268"],
            [1, "#ffe6c8"],
        ]),
    },
    variants: {
        sunset: { label: "Sunset", tone: "dark", seed: 12, values: {} },
        sorbet: {
            label: "Sorbet",
            tone: "light",
            seed: 13,
            values: {
                softness: 60, swirl: 65,
                colors: [[0, "#fbf6ee"], [0.25, "#ffc3a3"], [0.5, "#fdf0cf"], [0.75, "#b9d9e6"], [1, "#f6d3d2"]],
            },
        },
        deep: {
            label: "Deep",
            tone: "dark",
            seed: 8,
            values: {
                arrangement: "corner", swirl: 65,
                colors: [[0, "#05080a"], [0.4, "#06161a"], [0.65, "#0d4a4c"], [0.85, "#2fae86"], [1, "#e9f5a8"]],
            },
        },
        afterglow: {
            label: "Afterglow",
            tone: "dark",
            seed: 16,
            values: {
                arrangement: "horizon", points: 6, swirl: 30,
                colors: [[0, "#13213d"], [0.3, "#3d5a86"], [0.55, "#c58a93"], [0.78, "#f8a468"], [1, "#ffe9b8"]],
            },
        },
        moss: {
            label: "Moss",
            tone: "dark",
            seed: 12,
            values: {
                points: 6, swirl: 65, softness: 50,
                colors: [[0, "#08231a"], [0.2, "#2b7a45"], [0.4, "#e6e59a"], [0.6, "#0c4034"], [0.8, "#a9c83e"], [1, "#06140f"]],
            },
        },
    },
    glsl: ({ arrangement }) => `
  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), mouse = centered(uPointer.xy);
    float turn = 6.2831853 * uPhase;
    // The whirls rock and come back: a whole turn of them would take the calm side away from the text.
    float sway = .94 + .6 * sin(turn - .94);
    vec2 q = stir(p * .55, .42 * $swirl, 3, $seed(4), sway, 0.) / .55;
    vec3 sum = vec3(0.);
    float total = 1e-6, vivid = 0., alone = 0.;
    for (int i = 0; i < int($points); i++) {
      float part = float(i) / ($points - 1.);
      uint bits = hashCell(vec2(i, 0), $seed(1));
      vec3 dice = random3(bits), more = random3(hash(uvec2(bits, 1)));
      vec2 at, wide;
      ${ARRANGEMENTS[arrangement]}
      at = centered(at + $drift * (vec2(sin(turn + 6.28 * dice.z), sin(turn + 6.28 * more.y))
        + .4 * vec2(sin(2. * turn + 6.28 * more.z), sin(2. * turn + 6.28 * dice.y))) * .7);
      at.y += .25 * uScroll * (more.z - .2);
      at += (mouse - at) * .7 * $pointer * uPointer.z * exp(-2. * dot(mouse - at, mouse - at));
      vec2 d = (q - at) / (wide * mix(.18, .33, $softness) * exp2($variety * (2. * more.x - 1.)) * sqrt(max(uFrame.x, uFrame.y)));
      float weight = exp(-.5 * dot(d, d));
      vec3 lab = toOklab($colors(part));
      sum += lab * weight;
      vivid += length(lab.yz) * weight;
      total += weight;
      alone += weight * weight;
    }
    vec3 lab = sum / total;
    // Where paints meet they turn gray, and light glows: give the color back, and some more.
    float meet = 1. - alone / total / total;
    lab.yz *= min(vivid / total / sqrt(dot(lab.yz, lab.yz) + 2e-4), 2.) * (1. + .45 * meet);
    // A wide light that slides over it.
    lab.x += .07 * noise2(q * 1.1 + 9., $seed(5), turn).x * (.3 + lab.x);
    return vec4(fineGrain(fromOklab(lab), p, $grain, $seed(9)), 1.);
  }`,
});
