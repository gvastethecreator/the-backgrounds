import { choice, defineEffect, main, number } from "../../engine/contract.js";
/**
 * The past, aged by as many seconds as have gone by, under the present.
 *
 * Keeping the greater of the two gives the same trail however many steps it takes, so it does
 * not depend on the screen. The final step ages it again up to this very moment: the memory
 * can go slower than the picture and nothing stutters.
 */
const trail = (fade) => `
vec4 $past(vec2 uv) {
  vec2 texels = vec2(textureSize($history, 0));
  float unit = min(texels.x, texels.y);
  vec2 p = (uv - .5) * texels * exp2(-log2(1. + $zoom) * $historyAge);
  float turn = $spin * $historyAge;
  uv = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p / texels + .5;

  // Blurs a fixed amount per second. Below one texel the filter would blur more than asked,
  // so the samples stay one texel away and weigh less.
  float blur = .04 * $softness * unit;
  float spread = blur * blur * $historyAge / $length;
  float reach = max(1., 2. * sqrt(spread));
  float weight = spread / (2. * reach * reach);
  vec2 x = vec2(reach / texels.x, 0.), y = vec2(0., reach / texels.y);
  vec4 near = texture($history, uv - x) + texture($history, uv + x)
    + texture($history, uv - y) + texture($history, uv + y);
  return mix(texture($history, uv), near * .25, 4. * weight) * exp2(-$historyAge / $length);
}
vec4 $trail(vec4 color, vec2 uv) {
  vec4 past = $past(uv);
  ${fade === "dark"
    ? "return max(color, past);"
    : `// Towards light, what lasts is the shade.
  vec4 shade = max(vec4(color.a - color.rgb, color.a), vec4(past.a - past.rgb, past.a));
  return vec4(shade.a - shade.rgb, shade.a);`}
}`;
export default defineEffect({
    label: "Trails",
    about: "Whatever moves leaves an echo behind it that slowly fades.",
    version: 1,
    place: "memory",
    cost: "medium",
    controls: {
        length: main(number("Length", { unit: "s", min: 0.02, max: 2, default: 0.25 })),
        zoom: main(number("Zoom", { unit: "%/s", min: -50, max: 50, default: 8, step: 1 })),
        spin: number("Spin", { unit: "°/s", min: -90, max: 90, default: 0, step: 1 }),
        softness: number("Softness", { min: 0, max: 1, default: 0.3 }),
        fade: choice("Fade to", { dark: "Dark", light: "Light" }, "dark"),
    },
    variants: {
        light: { label: "Light trails", values: {} },
        motion: { label: "Motion blur", values: { length: 0.08, zoom: 0, softness: 0.1 } },
        tunnel: { label: "Echo tunnel", values: { length: 0.7, zoom: 40, spin: 30, softness: 0.1 } },
        ink: {
            label: "Ink on paper",
            tone: "light",
            values: { length: 0.6, zoom: 0, softness: 0.6, fade: "light" },
        },
    },
    passes: [
        {
            name: "history",
            memory: "frame",
            reads: { picture: "input", history: "history" },
            glsl: ({ fade }) => `${trail(fade)}
      vec4 $main(vec2 uv) { return $trail(texture($picture, uv), uv); }`,
        },
    ],
    reads: { history: "history" },
    glsl: ({ fade }) => `${trail(fade)}
  vec4 $effect(vec4 color, vec2 uv) { return $trail(color, uv); }`,
    // After 8 half-lives 1/256 is left: less than one step of an 8-bit screen.
    settle: ({ length }) => 8 * length,
});
