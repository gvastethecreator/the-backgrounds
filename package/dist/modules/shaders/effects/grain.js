import { choice, defineEffect, main, number } from "../../engine/contract.js";
/** Each one gives the grain of the red, the green and the blue, around 0. `g` is in grains. */
const TEXTURES = {
    film: `
    vec2 fine = noise2(mat2(.8, .6, -.6, .8) * g, bits, 0.), wide = noise2(mat2(.6, .8, -.8, .6) * g * .47, bits + 1u, 0.);
    vec3 grain = vec3(fine.x + .6 * wide.x);
    if ($color > 0.) {
      vec2 other = noise2(mat2(.96, .28, -.28, .96) * g * .9, bits + 2u, 0.);
      grain = mix(grain, vec3(grain.x, fine.y + .6 * wide.y, other.x + .6 * other.y), .8 * $color);
    }`,
    // Tooth, and fibers: the lines where a slow noise is 0, seen only here and there.
    paper: `
    vec2 tooth = noise2(mat2(.8, .6, -.6, .8) * g * .8, bits, 0.), cloud = noise2(mat2(.6, .8, -.8, .6) * g * .12, bits + 1u, 0.);
    float hair = 0.;
    for (uint i = 2u; i < 5u; i++) {
      float scale = .016 + .006 * float(i);
      vec2 q = mat2(.6, .8, -.8, .6) * g * scale + 37. * float(i);
      vec3 slope = noiseSlope(q, bits + i, 0.);
      float far = slope.x / max(length(slope.yz), .3) / scale;
      hair += (i == 3u ? 1. : -1.) * exp(-3. * far * far) * ramp(noise2(q * 2.3, bits + 8u + i, 0.).x, .1, .35);
    }
    vec3 grain = vec3(.7 * tooth.x + .22 * cloud.x + .6 * hair) + .5 * $color * vec3(cloud.y, 0., -cloud.y);`,
};
/**
 * The grain of a film or of a paper. It is density: it lets more or less light through and never adds
 * any. So black stays clean, white does not burn out and the middle tones carry it.
 *
 * It has a clock of its own, `Rate`, with a whole number of changes per loop.
 */
export default defineEffect({
    label: "Grain",
    about: "The fine grain of a photo film, moving or still, or the fibers of a paper.",
    version: 1,
    place: "finish",
    cost: "light",
    controls: {
        amount: main(number("Amount", { min: 0, max: 1, default: 0.3 })),
        size: main(number("Size", { min: 0.75, max: 4, default: 1.25, unit: "px", step: 0.05 })),
        texture: choice("Texture", { film: "Film", paper: "Paper" }, "film"),
        tone: number("Tone", { min: -1, max: 1, default: 0 }),
        color: number("Color", { min: 0, max: 1, default: 0 }),
        rate: number("Rate", { min: 0, max: 24, default: 12, unit: "Hz", step: 1 }),
    },
    variants: {
        fine: { label: "Fine Film", values: {} },
        coarse: { label: "Coarse 16mm", values: { amount: 0.6, size: 2.2, color: 0.35, tone: -0.2, rate: 16 } },
        paper: { label: "Still Paper", tone: "light", values: { texture: "paper", amount: 0.5, size: 1.25, tone: 1, rate: 0 } },
    },
    glsl: ({ texture }) => `vec4 $effect(vec4 color, vec2 uv) {
    vec3 light = color.rgb / max(color.a, 1e-4);
    vec2 g = centered(uv) / (1.5 * $size * uPx) + 4096.;
    uint bits = hash(uvec2($seed(1), uint(uPhase * round($rate * uLoop) + .001)));
    ${TEXTURES[texture]}
    // How much each tone carries: most in the middle, which Tone moves, and nothing in black nor in white.
    float tone = pow(clamp(pow(luma(light), 1. / 3.), 0., 1.), exp2(1.5 * $tone));
    float carries = sqrt(4. * tone * (1. - tone));
    return vec4(light * exp2(2.2 * $amount * carries * grain) * color.a, color.a);
  }`,
});
