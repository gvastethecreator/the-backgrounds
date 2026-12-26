import { color, defineEffect, main, number, percent, point } from "../../engine/contract.js";
/**
 * Light lost towards the edges, as in a lens: slowly at first, and never all of it at once, so the
 * picture is still there in the corners. The one farthest from the center loses exactly `Amount`.
 */
export default defineEffect({
    label: "Vignette",
    about: "The edges fade to a color, so the eye stays in the middle.",
    version: 2,
    place: "finish",
    cost: "light",
    controls: {
        amount: main(number("Amount", { min: 0, max: 1, default: 0.45 })),
        size: percent("Size", 45),
        softness: percent("Softness", 70, 100, 5),
        roundness: number("Roundness", { min: 0, max: 1, default: 0.3 }),
        center: point("Center", 50, 50),
        color: main(color("Color", "#000000")),
    },
    variants: {
        lens: { label: "Lens Falloff", values: {} },
        spotlight: { label: "Spotlight", values: { amount: 0.94, size: 10, softness: 45, roundness: 1, center: [64, 54] } },
        white: { label: "White Fade", tone: "light", values: { amount: 1, size: 30, softness: 80, color: "#ffffff" } },
    },
    glsl: `vec4 $effect(vec4 color, vec2 uv) {
    // An oval that touches the edges, or a circle. Both measure 1.414 from the middle to a corner.
    vec2 unit = 2. * mix(vec2(1.), uFrame / length(uFrame) * 1.4142136, $roundness);
    float corner = length(max($center, 1. - $center) * unit);
    float past = max(length((uv - $center) * unit) - $size, 0.) / (corner - $size);
    // The fourth power of the cosine, which is how a lens darkens.
    vec2 fall = 1. + vec2(past * past, 1.) / (1.44 * $softness * $softness);
    vec2 loss = 1. - 1. / (fall * fall);
    return mix(color, vec4($color * color.a, color.a), $amount * loss.x / loss.y);
  }`,
});
