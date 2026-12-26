import { defineBackground } from "../../engine/contract.ts";

/** Lamps on circles that never meet: every frame changes as much as the one before. */
export default defineBackground({
  label: "Steady",
  about: "Lamps that go round at a steady pace.",
  family: "Test",
  version: 1,
  loop: 4,
  still: 0,
  controls: {},
  variants: { only: { label: "Only", tone: "dark", values: {} } },
  glsl: `vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    float light = .01;
    for (int i = 0; i < 3; i++) {
      float angle = 6.2831853 * uPhase * float(i % 2 * 2 - 1);
      vec2 at = vec2(cos(angle), sin(angle)) * (.1 + .13 * float(i));
      light += 1. - smoothstep(.02, .04, length(p - at));
    }
    return vec4(vec3(light), 1.);
  }`,
});
