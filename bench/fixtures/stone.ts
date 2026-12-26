import { choice, defineBackground, main, percent } from "../../engine/contract.ts";

/** A costly drawing that is made once, under a light that moves and follows the hour. */
export default defineBackground({
  label: "Stone",
  about: "Veined stone under a light that moves.",
  family: "Test",
  version: 1,
  loop: 6,
  still: 1,
  controls: {
    grain: main(percent("Grain", 30, 100, 5)),
    tone: main(percent("Tone", 50)),
    follow: choice("Follow", { clock: "Clock", fixed: "Fixed" }, "clock"),
  },
  variants: { only: { label: "Only", tone: "dark", values: {} } },
  clock: ({ follow }) => follow === "clock",
  passes: [
    {
      name: "stone",
      once: true,
      glsl: `vec4 $main(vec2 uv) {
        vec2 p = centered(uv) / $grain;
        return vec4(vec3(.5 + fbm2(p, 6, .6, 5u, 0., uTexel / $grain).x), 1.);
      }`,
    },
  ],
  reads: { stone: "stone" },
  glsl: ({ follow }) => `vec4 $background(vec2 uv) {
    float hour = ${follow === "clock" ? "mix(6., uValue.x, uValue.y)" : "6."};
    float day = .6 - .4 * cos(6.2831853 * hour / 24.);
    float lit = .7 + .3 * sin(6.2831853 * (uv.x + uPhase));
    return vec4(texture($stone, uv).rgb * day * lit * $tone, 1.);
  }`,
});
