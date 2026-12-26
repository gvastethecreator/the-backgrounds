import { defineBackground } from "../../engine/contract.ts";

/** One lamp in the middle, to measure its halo. */
export default defineBackground({
  label: "Lamp",
  about: "One lamp in the middle.",
  family: "Test",
  version: 1,
  loop: 1,
  still: 0,
  controls: {},
  variants: { only: { label: "Only", tone: "dark", values: {} } },
  glsl: `vec4 $background(vec2 uv) {
    return vec4(vec3(ramp(length(centered(uv)), .06, .05)), 1.);
  }`,
});
