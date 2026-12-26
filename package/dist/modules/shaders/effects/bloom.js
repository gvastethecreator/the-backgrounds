import { color, defineEffect, main, number } from "../../engine/contract.js";
import { pyramid } from "../lib/pyramid.js";
/**
 * Light that spills around what is brighter than the rest.
 *
 * In a light picture nearly everything is bright. There each place only takes the light that is not
 * its own already, and less the lighter it is around: a plain wall stays as it was.
 *
 * It is a soft threshold, a pyramid and a shoulder.
 */
const BRIGHT = `
vec3 $bright(vec3 light) {
  float bright = luma(light);
  float threshold = pow($threshold, 2.2);
  float knee = max(threshold * $softness, 1e-4);
  float soft = clamp(bright - threshold + knee, 0., 2. * knee);
  return light * max(soft * soft / (4. * knee), bright - threshold) / max(bright, 1e-4);
}`;
/** The bright light, and in the alpha how light the picture is, for the final step to know what is around. */
const EXTRACT = `${BRIGHT}
vec4 $light(vec2 uv) {
  vec3 light = texture($picture, uv).rgb;
  return vec4($bright(light), min(luma(light), 1.));
}
vec4 $main(vec2 uv) {
  vec2 d = .25 / uSize, e = vec2(d.x, -d.y);
  return ($light(uv + d) + $light(uv - d) + $light(uv + e) + $light(uv - e)) * .25;
}`;
export default defineEffect({
    label: "Bloom",
    about: "Bright areas glow and spill their light around them.",
    version: 2,
    place: "light",
    cost: "medium",
    controls: {
        strength: main(number("Strength", { min: 0, max: 3, default: 0.8 })),
        size: main(number("Size", { min: 0, max: 1, default: 0.6 })),
        threshold: number("Threshold", { min: 0, max: 1, default: 0.5 }),
        softness: number("Softness", { min: 0, max: 1, default: 0.5 }),
        tint: color("Tint", "#ffffff"),
        tintAmount: number("Tint amount", { min: 0, max: 1, default: 0 }),
    },
    variants: {
        soft: { label: "Soft glow", values: {} },
        neon: { label: "Neon", values: { strength: 2.6, size: 0.4, threshold: 0.4, softness: 0.2 } },
        halation: {
            label: "Halation",
            values: { strength: 2.2, size: 0.45, threshold: 0.45, tint: "#ff4a1c", tintAmount: 0.9 },
        },
    },
    passes: pyramid({ levels: 6, first: EXTRACT, wide: ".45 + .45 * $size" }),
    reads: { glow: "up0", wide: "down5" },
    glsl: `${BRIGHT}
  vec4 $effect(vec4 color, vec2 uv) {
    float around = min(spread($wide, uv).a, 1.);
    vec3 glow = max(texture($glow, uv).rgb - $bright(color.rgb) * ramp(around, .1, .4), 0.);
    glow *= (1. - around) * mix(vec3(1.), $tint, $tintAmount) * $strength * 4.;
    // Fills what is left up to white and slows down near it, so nothing burns out. The white of a light
    // above 1 is its strongest channel: up to 1, the others would stay behind and stain it.
    vec3 room = max(1., max(color.r, max(color.g, color.b))) - color.rgb;
    vec3 added = room * (1. - exp(-glow / max(room, 1e-4)));
    float cover = max(added.r, max(added.g, added.b));
    return vec4(color.rgb + added, color.a + cover * (1. - color.a));
  }`,
});
