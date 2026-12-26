import { count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/**
 * Curtains of light that hang in the night, seen from the ground. The lower edge of each one is a line that
 * goes away, turns and comes back, and from all of it rays go up to one point far overhead.
 *
 * A pixel asks which places of that line are under its ray, and how much curtain it takes in there. Where
 * the curtain turns, it is a lot, and that is why the folds shine: nothing is drawn on top. How much is
 * exact, by the parabola between three places of the line, as in `foldedSheet`.
 */
export default defineBackground({
    label: "Aurora",
    about: "Northern lights: folded curtains of green and pink rays over a sky with stars.",
    family: "Sky and Water",
    version: 2,
    loop: 36,
    still: 8,
    controls: {
        curtains: count("Curtains", 2, 1, 4),
        folds: main(percent("Folds", 60)),
        height: main(percent("Height", 55, 100, 20)),
        rays: main(percent("Rays", 60)),
        near: point("Nearest end", 100, 100),
        fringe: percent("Fringe", 25),
        stars: percent("Stars", 45),
        colors: palette("Colors", [
            [0, "#030812"],
            [0.18, "#0a2230"],
            [0.32, "#ff3f96"],
            [0.5, "#4dff9a"],
            [0.75, "#1fae8c"],
            [1, "#5a3fc0"],
        ]),
    },
    variants: {
        "arctic-green": { label: "Arctic Green", tone: "dark", seed: 11, values: { fringe: 75 } },
        "solar-storm": {
            label: "Solar Storm",
            tone: "dark",
            seed: 3,
            values: {
                curtains: 3, folds: 85, height: 85, rays: 75, near: [0, 94],
                colors: [[0, "#07040f"], [0.18, "#1c0d22"], [0.32, "#ff9d5c"], [0.5, "#ff4a5e"], [0.75, "#c2205c"], [1, "#5b1f9a"]],
            },
        },
        "pale-veil": {
            label: "Pale Veil",
            tone: "dark",
            seed: 3,
            values: {
                curtains: 1, folds: 35, height: 80, rays: 15, fringe: 10, stars: 70,
                colors: [[0, "#050a16"], [0.18, "#101f33"], [0.32, "#a9c8d8"], [0.5, "#a8e6cf"], [0.75, "#5f9fae"], [1, "#3c5a94"]],
            },
        },
        "quiet-arc": {
            label: "Quiet Arc",
            tone: "dark",
            values: {
                curtains: 1, folds: 15, height: 28, rays: 80, near: [100, 46], fringe: 30, stars: 65,
                colors: [[0, "#04060f"], [0.18, "#16243f"], [0.32, "#ff4f7e"], [0.5, "#b8ff8a"], [0.75, "#43c98f"], [1, "#2a5f9e"]],
            },
        },
        "first-light": {
            label: "First Light",
            tone: "light",
            seed: 3,
            values: {
                curtains: 2, folds: 55, height: 60, rays: 40, fringe: 20, stars: 0,
                colors: [[0, "#8fb4d6"], [0.18, "#fbdcc4"], [0.32, "#ffc4cf"], [0.5, "#effff2"], [0.75, "#c9f7e6"], [1, "#d6d2ff"]],
            },
        },
    },
    passes: [
        {
            name: "curtain",
            size: 540,
            glsl: `
      /**
       * The lower edge of curtain i at s, -1 to 1: where it is, and how near. It is a line far over the ground,
       * so what is near is high in the picture and large, and what is far comes down to the horizon.
       */
      vec3 $hem(float s, int i) {
        float turn = 6.2831853 * uPhase * (i % 2 == 0 ? 1. : -1.), u = .5 * s + .5;
        uint bits = hashCell(vec2(i, 0), $seed(1));
        vec3 a = random3(bits), b = random3(hash(uvec2(bits, 3)));
        vec3 t = vec3(8.5, 21., 43.) * u + 6.2831853 * a + .4 * sin(vec3(4., 7., 9.) * u + 6.2831853 * b + turn) + .3 * sin(turn + b);
        vec3 deep = $folds * vec3(.62, .15, .04) * (.7 + .3 * sin(vec3(3., 8., 13.) * u + 6.2831853 * b.yzx));
        float near = .16 + 1.05 * u * u + .1 * u + .3 * u * dot(deep, cos(t));
        // It comes from the other side of the picture, down on the horizon.
        vec2 end = centered($near);
        float low = max(-.36 * uFrame.y, end.y - 1.1);
        return vec3(mix(-.84, 1.2, u) * end.x + (near + .12) * dot(deep, sin(t)) + .1 * float(i),
          mix(low, end.y, (near - .16) / 1.35) + .1 * float(i), near);
      }

      vec4 $main(vec2 uv) {
        vec2 p = centered(uv);
        vec3 light = vec3(0.);
        const int nodes = 64;
        const float ds = 2.2 / float(nodes - 1);
        // Where all the rays meet.
        vec2 over = vec2(.25 * uFrame.x, .5 * uFrame.y + 1.6);
        float down = over.y - p.y, lean = (p.x - over.x) / down;
        for (int i = 0; i < int($curtains); i++) {
          float q0 = 0., q1 = 0.;
          uint seed = $seed(20 + i);
          float turn = 6.2831853 * uPhase, thick = max(.006 + .004 * float(i), uTexel);
          for (int j = 0; j < nodes; j++) {
            float s = ds * float(j) - 1.1;
            vec3 hem = $hem(s, i);
            float q2 = ((hem.x - over.x) / (over.y - hem.y) - lean) * down;
            if (j > 1) {
              float lo = .5 * (q0 + q1), A = lo - 2. * q1 + .5 * (q1 + q2), B = q1 - lo;
              if (abs(A) < 1e-5) A = 1e-5;
              // The two ways of the parabola, from where they enter the thickness of the curtain to where they leave.
              vec2 wide = thick * vec2(.5, 1.), in2 = B * B - A * (lo + wide), out2 = in2 + 2. * A * wide;
              in2 = sqrt(max(in2, 0.)); out2 = sqrt(max(out2, 0.));
              for (int k = 0; k < 2; k++) {
                float way = k == 0 ? 1. : -1.;
                vec2 t0 = clamp((way * in2 - B) / A, 0., 1.), t1 = clamp((way * out2 - B) / A, 0., 1.);
                vec2 much = abs(t0 - t1);
                if (much.y <= 0.) continue;
                float here = s + (.5 * (t0.y + t1.y) - 1.5) * ds, packed = dot(much / wide, vec2(.25)) * ds;
                hem = $hem(here, i);
                float up = (p.y - hem.y) / (over.y - hem.y) * length(over - hem.xy);
                if (up < -.02) continue;
                float print = much.y * ds;
                vec2 fine = fbm2(vec2(here * 46., .4 * up), 4, .75, seed, turn, print * 46.);
                vec2 slow = noise2(vec2(here * 3.1, 3.), seed + 9u, turn);
                float tall = $height * hem.z * max(.75 + .5 * slow.x + .5 * $rays * fine.y, .2);
                float rise = up / tall;
                float glow = ramp(up / hem.z, -.012, .05) * exp(-1.9 * rise) * max(1. + 6. * $rays * fine.x, .05);
                glow *= ramp(slow.y, -.42, .2) * ramp(here, -1.05, -.6);
                // The fringe is under the rest and not over it: mixed, they would turn brown.
                float under = exp(-pow((up / hem.z - .012) / .028, 2.)) * ramp($height, .1, .5);
                vec3 own = $colors(clamp(.5 + .3 * rise, .5, 1.)) * (1. - min(2. * $fringe, 1.) * under) + $colors(.32) * 1.2 * $fringe * under;
                light += own * glow * packed / (1. + .4 * float(i));
              }
            }
            q0 = q1; q1 = q2;
          }
        }
        return vec4(light, 1.);
      }`,
        },
        {
            name: "small",
            size: 32,
            reads: { curtain: "curtain" },
            glsl: `vec4 $main(vec2 uv) { return meanLight($curtain, uv - .5 / uSize, uv + .5 / uSize); }`,
        },
        {
            // The air around glows too.
            name: "air",
            size: 60,
            reads: { small: "small" },
            glsl: `vec4 $main(vec2 uv) {
        vec4 sum = vec4(0.);
        for (int i = 0; i < 96; i++) {
          float far = (float(i) + .5) / 96., turn = 2.39996 * float(i);
          sum += vec4(texture($small, uv + .28 * sqrt(far) * vec2(cos(turn), sin(turn)) / uFrame).rgb, 1.) * exp(-3. * far);
        }
        return sum / sum.a;
      }`,
        },
    ],
    reads: { curtain: "curtain", air: "air" },
    glsl: `vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    vec3 night = mixOklab($colors(.18), $colors(0.), ramp(uv.y, 0., .75));
    vec3 light = texture($curtain, uv).rgb + .5 * texture($air, uv).rgb;
    // A low aurora leaves the sky over its far end for a text, so the stars get fewer and fainter on their way there.
    float calm = ramp($height, .5, .3) * ramp((uv.x - .5) * sign($near.x - .5) - .6 * uv.y, .15, -.55);
    night += stars(p, $stars * (1. - .75 * calm), $seed(6), 6.2831853 * uPhase, uTexel) * (1. - .8 * calm) * exp(-2. * luma(light));
    // On a sky that is already light there is less to add.
    float most = max(max(light.r, light.g), max(light.b, 1e-4)), cover = 1. - exp(-most);
    return vec4(night * (1. - .75 * cover) + light / most * cover * 1.05, 1.);
  }`,
});
