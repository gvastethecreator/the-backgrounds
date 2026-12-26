import { color, defineBackground } from "../../engine/contract.ts";

/** Gray and Scott's reaction, written from their equations: a memory with steps of its own. */
export default defineBackground({
  label: "Reaction",
  about: "Spots that grow and divide.",
  family: "Test",
  version: 1,
  loop: 6,
  still: 2,
  controls: {
    ground: color("Ground", "#14110f"),
    growth: color("Growth", "#f0b27a"),
  },
  variants: { only: { label: "Only", tone: "dark", values: {} } },
  passes: [
    {
      name: "state",
      size: 180,
      memory: { rate: 240, warmup: 2400 },
      reads: { state: "state" },
      glsl: `vec2 $at(ivec2 cell) {
        return texelFetch($state, clamp(cell, ivec2(0), ivec2(uSize) - 1), 0).xy;
      }
      vec4 $main(vec2 uv) {
        ivec2 cell = ivec2(gl_FragCoord.xy);
        if (uStep < .5) {
          return vec4(1., step(.985, random1(hashCell(vec2(cell / 6), $seed(1)))), 0., 1.);
        }
        vec2 s = $at(cell);
        vec2 spread = .2 * ($at(cell + ivec2(1, 0)) + $at(cell - ivec2(1, 0))
          + $at(cell + ivec2(0, 1)) + $at(cell - ivec2(0, 1)))
          + .05 * ($at(cell + ivec2(1, 1)) + $at(cell - ivec2(1, 1))
          + $at(cell + ivec2(1, -1)) + $at(cell + ivec2(-1, 1))) - s;
        float eaten = s.x * s.y * s.y;
        s += vec2(spread.x - eaten + .037 * (1. - s.x), .5 * spread.y + eaten - .097 * s.y);
        return vec4(clamp(s, 0., 1.), 0., 1.);
      }`,
    },
  ],
  reads: { state: "state" },
  glsl: `vec4 $background(vec2 uv) {
    float grown = texture($state, uv).y;
    return vec4(mix($ground, $growth, ramp(grown, .08, .32)), 1.);
  }`,
});
