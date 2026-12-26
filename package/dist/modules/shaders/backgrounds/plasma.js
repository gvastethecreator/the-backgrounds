import { choice, count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/**
 * How a veil lies around the core. `at.x` runs along it and `at.y` across it, where the sheet at
 * rest goes from -1 to 1. `scale` is how much each of them grows per short side, and `glow` how much
 * light gets there. `turns` are the waves along the veil and `drift` their laps per loop.
 */
const FORMS = {
    stream: {
        at: `
      float angle = (a.x - .5) * .9 + (i % 2 == 0 ? .3 : -.45);
      p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
      p.y += .14 * sin(p.x * 2.3 + 6.2831853 * a.y + turn);
      float wide = mix(.12, .75, ramp(abs(p.x), 0., 1.3));
      vec2 at = vec2(p.x, p.y / wide), scale = vec2(1., 1. / wide);
      float glow = exp(-1.2 * dot(p, p));`,
        turns: "vec4(1.4, -2.1, 3., -4.3) * (.8 + .4 * vec4(b, a.z))",
        drift: "vec4(1, -1, 1, -1)",
    },
    flame: {
        at: `
      p.x += (a.x - .5) * .25 + (.05 + .16 * p.y) * sin(p.y * 3.1 + 6.2831853 * a.y - turn);
      float wide = mix(.07, .7, ramp(p.y, -.25, 1.5));
      vec2 at = vec2(p.y, p.x / wide), scale = vec2(1., 1. / wide);
      float glow = ramp(p.y, -.3, .12) * exp(-1.1 * p.y * p.y);`,
        turns: "vec4(2.1, 3.1, 4.5, 6.4) * (.8 + .4 * vec4(b, a.z))",
        drift: "vec4(-1, -2, -2, -3)",
    },
    // Outside the ring the same sheet has more room, so it opens and pales by itself.
    corona: {
        at: `
      float far = max(length(p), .02);
      vec2 at = vec2(atan(p.y, p.x), 2.1 * log(2. * far) - .25), scale = vec2(1., 2.1) / far;
      float glow = 1.;`,
        turns: "vec4(1, -2, 3. + floor(3. * a.x), -5. - floor(3. * b.x)) * (i % 2 == 0 ? 1. : -1.)",
        drift: "vec4(1, -1, 1, -1)",
    },
};
/**
 * Veils of light folded in depth and seen on edge. Each one is a sheet, `s` from -1 to 1, that waves
 * push up and down. Where it folds back, more of it falls on the same pixel: that is all its light. How
 * much is exact and not sampled, in `foldedSheet`.
 */
export default defineBackground({
    label: "Plasma",
    about: "Thin veils of light that fold into a stream, a flame or a corona.",
    family: "Light",
    version: 1,
    loop: 24,
    still: 17,
    controls: {
        form: main(choice("Form", { stream: "Stream", flame: "Flame", corona: "Corona" }, "stream")),
        core: point("Core", 68, 52),
        reach: main(percent("Reach", 85, 150, 10)),
        veils: count("Veils", 3, 1, 6),
        curl: main(percent("Curl", 60)),
        edge: percent("Edge", 65),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#04040d"],
            [0.25, "#2c1a96"],
            [0.5, "#2f6dff"],
            [0.75, "#6fdcff"],
            [1, "#f8fdff"],
        ]),
    },
    variants: {
        "cold-veil": { label: "Cold Veil", tone: "dark", values: {} },
        corona: {
            label: "Corona",
            tone: "dark",
            values: {
                form: "corona", core: [50, 50], reach: 64, curl: 45,
                colors: [[0, "#050308"], [0.25, "#4a1466"], [0.5, "#d1386e"], [0.75, "#ff9d6b"], [1, "#fff4e2"]],
            },
        },
        ember: {
            label: "Ember",
            tone: "dark",
            values: {
                form: "flame", core: [72, 2], reach: 100, veils: 4, curl: 55,
                colors: [[0, "#070302"], [0.25, "#6a0d0c"], [0.5, "#d8360c"], [0.75, "#ffa33c"], [1, "#fff3d0"]],
            },
        },
        whisper: {
            label: "Whisper",
            tone: "dark",
            values: {
                core: [74, 24], reach: 140, veils: 2, curl: 38, edge: 62,
                colors: [[0, "#0d0c0d"], [0.25, "#1f1a1b"], [0.5, "#43383a"], [0.75, "#8c7568"], [1, "#e6cfb4"]],
            },
        },
        paper: {
            label: "Paper",
            tone: "light",
            values: {
                form: "corona", core: [100, 55], reach: 108, curl: 55, edge: 85,
                colors: [[0, "#f5f1ea"], [0.25, "#f7c9ae"], [0.5, "#f2877c"], [0.75, "#c04a9c"], [1, "#43279a"]],
            },
        },
    },
    glsl: ({ form }) => `
  /** Light of veil i in x, and in y which part of the sheet it comes from. */
  vec2 $veil(vec2 p, int i, float pixel) {
    float turn = 6.2831853 * uPhase;
    uint bits = hashCell(vec2(i, 0), $seed(1));
    vec3 a = random3(bits), b = random3(hash(uvec2(bits, 3)));
    ${FORMS[form].at}
    return vec2(glow, 1.) * foldedSheet(at, scale,
      vec4(.95, .57, .3, .11) * $curl, ${FORMS[form].turns}, vec4(2.1, 3.9, 6.1, 9.7) * (.85 + .3 * vec4(a, b.x)),
      6.2831853 * vec4(a.yz, b.xy) + turn * ${FORMS[form].drift},
      // Even the sharpest edge has a width of its own. The far veils are out of focus.
      (.0012 + .04 * (1. - $edge) * (1. - $edge)) * scale.y + .009 * float(i * i),
      pixel, vec4(6.2831853 * b + turn, .32));
  }

  vec4 $background(vec2 uv) {
    vec2 core = centered(mix($core, uPointer.xy, .5 * $pointer * uPointer.z));
    float reach = $reach * (1. + .3 * uScroll);
    vec2 p = (centered(uv) - core) / reach;
    float heat = exp(-2.5 * dot(p, p));
    vec3 light = mix($colors(0.), $colors(.25), .09 * heat);
    for (int i = int($veils) - 1; i >= 0; i--) {
      vec2 veil = $veil(p, i, uTexel / reach);
      float cover = 1. - exp(-.38 * exp2(-.4 * float(i)) * (.75 + 1.1 * heat * heat) * veil.x);
      float tone = .24 + .2 * veil.y + .22 * heat + .75 * cover * cover;
      light = mix(light, $colors(clamp(tone, 0., 1.)) * (1. + .5 * cover), cover);
    }
    return vec4(light, 1.);
  }`,
});
