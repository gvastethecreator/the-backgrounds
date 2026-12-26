import {
  choice, count, cycles, defineBackground, main, number, palette, percent,
} from "../../engine/contract.ts";

/**
 * Lamps going round over a dusk. The example that `shaders/README.md` points to, and what the
 * effects are tested on. It is not for the catalog.
 */
export default defineBackground({
  label: "Lights",
  about: "A few lights, on a dark or a light ground.",
  family: "Test",
  version: 1,
  loop: 6,
  still: 2,
  controls: {
    lamps: main(count("Lamps", 9, 1, 16)),
    size: main(percent("Size", 2.2, 8, 0.5)),
    turns: cycles("Turns", 1),
    ring: number("Ring", { unit: "px", min: 0, max: 8, default: 0, step: 0.5 }),
    ground: choice("Ground", { fade: "Fade", flat: "Flat" }, "fade"),
    pointer: percent("Pointer", 0),
    colors: palette("Colors", [
      [0, "#0b0b0f"],
      [0.25, "#1a1210"],
      [0.5, "#ffa04a"],
      [1, "#7fd8c4"],
    ]),
  },
  variants: {
    dusk: { label: "Dusk", tone: "dark", values: {} },
    paper: {
      label: "Paper",
      tone: "light",
      values: {
        ground: "flat",
        ring: 1.5,
        pointer: 60,
        colors: [
          [0, "#efe9e0"],
          [0.25, "#efe9e0"],
          [0.5, "#c8553d"],
          [1, "#588157"],
        ],
      },
    },
  },
  glsl: ({ ground }) => `vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    vec2 cursor = centered(uPointer.xy);
    vec3 light = $colors(${ground === "fade" ? ".25 * (1. - uv.y)" : ".125"});
    for (int i = 0; i < int($lamps); i++) {
      float n = float(i);
      vec3 chance = random3(hashCell(vec2(n, 0.), $seed(1)));
      float way = i % 3 == 0 ? -1. : 1.;
      float angle = 6.2831853 * (way * $turns * float(1 + i % 2) * uPhase + n * .381966 + chance.x * .1);
      vec2 at = vec2(cos(angle), sin(angle)) * (.12 + .32 * n / $lamps) * vec2(uFrame.x * .8, uFrame.y);
      at.y += .2 * uScroll;
      at += (cursor - at) * .3 * $pointer * uPointer.z;
      float radius = $size * (.55 + 1.2 * chance.y);
      float far = length(p - at) - radius;
      vec3 lamp = $colors(mix(.5, 1., float(i % 4) / 3.));
      // Soft over a part of its size, not over a pixel: it measures the same at any resolution.
      light = mix(light, lamp, ramp(far, 0., -.4 * radius));
      light = mix(light, lamp, $ring > 0. ? line(far - radius, $ring * uPx, uTexel) : 0.);
    }
    return vec4(light, 1.);
  }`,
});
