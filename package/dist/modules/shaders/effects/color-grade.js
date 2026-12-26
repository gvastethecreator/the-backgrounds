import { defineEffect, main, number } from "../../engine/contract.js";
/**
 * The basic settings of a photo. More light and more contrast bend the scale instead of cutting it, so
 * nothing burns out. Contrast and saturation are worked out in
 * OKLab, so they do not change the hue.
 */
export default defineEffect({
    label: "Color Grade",
    about: "Exposure, contrast, saturation, warmth and hue, as when developing a photo.",
    version: 1,
    place: "color",
    cost: "light",
    controls: {
        exposure: main(number("Exposure", { min: -2, max: 2, default: 0.2, unit: "stops", step: 0.05 })),
        contrast: number("Contrast", { min: 0.5, max: 2, default: 1.1 }),
        saturation: number("Saturation", { min: 0, max: 2, default: 1.05 }),
        temperature: main(number("Temperature", { min: -1, max: 1, default: 0.3 })),
        hue: number("Hue", { min: -180, max: 180, default: 0, unit: "°", step: 1 }),
    },
    variants: {
        warm: { label: "Warm Print", values: {} },
        cool: { label: "Cool Slate", values: { exposure: 0, contrast: 1.2, saturation: 0.55, temperature: -0.45 } },
        faded: { label: "Faded", values: { exposure: 0.1, contrast: 0.7, saturation: 0.75, temperature: 0.1 } },
    },
    glsl: `vec4 $effect(vec4 color, vec2 uv) {
    vec3 light = color.rgb / max(color.a, 1e-4);
    // Light above 1 is for Bloom: it goes around the scale and comes back at the end.
    float over = max(1., max(light.r, max(light.g, light.b)));
    light /= over;

    // A lamp of another color takes light away from the other end. The exposure gives it back.
    vec3 lamp = exp2($temperature * vec3(.5, 0., -.7));
    lamp /= max(lamp.r, lamp.b);
    light *= lamp;
    float gain = exp2($exposure) / luma(lamp), top = max(light.r, max(light.g, light.b));
    light *= gain > 1. ? gain / (1. + (gain - 1.) * pow(top, 1. + 1. / gain)) : gain;

    vec3 lab = toOklab(light);
    // More contrast bends the scale around the middle. Less of it lifts the black, as in an old print.
    float before = clamp(lab.x, 1e-4, 1.), after = mix(.88, before, $contrast);
    if ($contrast > 1.) {
      float up = pow(before / .6, $contrast), down = pow((1. - before) / .4, $contrast);
      // The lights keep their place, or pale colors would turn white.
      after = mix(.6 * up / (.6 * up + .4 * down), before, ramp(before, .6, 1.));
    }
    float c = cos($hue), s = sin($hue);
    lab = vec3(after, mat2(c, s, -s, c) * lab.yz * $saturation * min(after / before, 1.5));
    light = lab.x + lab.y * vec3(.3963377774, -.1055613458, -.0894841775) + lab.z * vec3(.2158037573, -.0638541728, -1.291485548);
    light = light * light * light * mat3(
      4.0767416621, -3.3077115913, .2309699292,
      -1.2684380046, 2.6097574011, -.3413193965,
      -.0041960863, -.7034186147, 1.707614701);

    // A color that no screen has turns paler until it fits, with the same light and hue.
    float gray = clamp(luma(light), 0., 1.);
    float low = min(light.r, min(light.g, light.b)), high = max(light.r, max(light.g, light.b));
    float fits = min(low < 0. ? gray / (gray - low) : 1., high > 1. ? (1. - gray) / (high - gray) : 1.);
    return vec4(max(mix(vec3(gray), light, fits), 0.) * over * color.a, color.a);
  }`,
});
