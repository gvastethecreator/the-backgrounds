import { defineBackground, percent } from "../../engine/contract.ts";

/** Wrong on purpose, to prove that the check notices: it jumps when the loop ends, and `idle` does nothing. */
export default defineBackground({
  label: "Broken",
  about: "Two mistakes for the check to find.",
  family: "Test",
  version: 1,
  loop: 4,
  still: 1,
  controls: { size: percent("Size", 20), idle: percent("Idle", 50) },
  variants: { only: { label: "Only", tone: "dark", values: {} } },
  glsl: `vec4 $background(vec2 uv) {
    vec2 at = .2 * vec2(cos(8. * uPhase), sin(8. * uPhase));
    return vec4(vec3(ramp(length(centered(uv) - at), $size + $idle * 0., 0.)), 1.);
  }`,
});
