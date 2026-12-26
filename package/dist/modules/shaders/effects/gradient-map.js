import { choice, defineEffect, main, number, palette } from "../../engine/contract.js";
/**
 * The dark of the picture takes the first color of the palette, and its light the last one.
 *
 * Where two neighbors in the palette are equally light the picture loses its drawing. `Keep light`
 * brings it back: it leaves the hue of the palette and takes the light of the picture.
 */
export default defineEffect({
    label: "Gradient Map",
    about: "Repaints everything with the colors of a palette, from dark to light, as in a duotone.",
    version: 1,
    place: "color",
    cost: "light",
    controls: {
        colors: main(palette("Colors", [[0, "#1d1a5e"], [1, "#ffd9c7"]])),
        shift: main(number("Shift", { min: -1, max: 1, default: 0 })),
        contrast: number("Contrast", { min: 0.5, max: 2, default: 1 }),
        keepLight: number("Keep light", { min: 0, max: 1, default: 0 }),
        keepColor: number("Keep color", { min: 0, max: 1, default: 0 }),
        order: choice("Order", { forward: "Dark to light", reverse: "Light to dark" }, "forward"),
    },
    variants: {
        inks: { label: "Two Inks", values: { shift: -0.3, contrast: 1.6 } },
        ramp: {
            label: "Brand Ramp",
            values: { shift: -0.15, contrast: 1.35, colors: [[0, "#12092e"], [0.35, "#5b1fd1"], [0.68, "#ff4d6d"], [1, "#ffe9a8"]] },
        },
        tinted: {
            label: "Tinted",
            values: { keepLight: 0.6, keepColor: 0.5, colors: [[0, "#062a30"], [0.5, "#1f9e94"], [1, "#f4f1d8"]] },
        },
    },
    glsl: ({ order }) => `vec4 $effect(vec4 color, vec2 uv) {
    vec3 light = color.rgb / max(color.a, 1e-4);
    light /= max(1., max(light.r, max(light.g, light.b)));
    vec3 own = toOklab(light);
    // Both bend the scale and leave its ends: no tone is lost.
    float at = pow(clamp(own.x, 0., 1.), exp2(-2. * $shift));
    float up = pow(at, $contrast), down = pow(1. - at, $contrast);
    at = up / (up + down);
    vec3 paint = toOklab($colors(${order === "reverse" ? "1. - at" : "at"}));
    return vec4(fromOklab(mix(paint, own, vec3($keepLight, vec2($keepColor)))) * color.a, color.a);
  }`,
});
