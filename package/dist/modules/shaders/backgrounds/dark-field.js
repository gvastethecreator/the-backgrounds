import { color, cycles, defineBackground, main, number, percent, point } from "../../engine/contract.js";
import { pyramid } from "../lib/pyramid.js";
/**
 * A straight beam of threads in a plane that four shears fold. Where a thread turns away from the beam it burns.
 * Everything is measured in heights of the picture, so that on a phone the bend is as tall as on a desktop.
 */
export default defineBackground({
    label: "Dark Field",
    about: "Thin white threads of light run side by side in the dark, fold over like a hairpin and glow red where they bend.",
    family: "Line",
    version: 1,
    loop: 30,
    still: 7.5,
    controls: {
        place: point("Place", 37, 70),
        width: main(percent("Beam width", 50, 100, 10)),
        spacing: main(percent("Spacing", 100, 300, 60)),
        length: percent("Length", 20),
        tilt: number("Tilt", { unit: "°", min: -180, max: 180, default: 0, step: 1 }),
        flow: cycles("Flow", 1, 3),
        pointer: percent("Pointer", 0),
        thread: color("Threads", "#fffbf6"),
        bend: main(color("Bend", "#ff5219")),
    },
    variants: {
        ember: { label: "Ember", tone: "dark", values: {} },
        flood: { label: "Flood", tone: "dark", values: { place: [39, 77], width: 79, length: 100 } },
        glacier: {
            label: "Glacier",
            tone: "dark",
            seed: 9,
            values: { spacing: 230, width: 50, length: 24, tilt: 150, place: [64, 38], thread: "#dcecff", bend: "#1450ff" },
        },
        aurum: {
            label: "Aurum",
            tone: "dark",
            seed: 2,
            values: { spacing: 75, width: 36, tilt: -48, place: [58, 78], thread: "#ffe2a8", bend: "#ff7a00" },
        },
    },
    passes: [
        {
            name: "threads",
            glsl: `
      // The shears: direction, how close their waves are and where they start.
      const mat4 $FOLDS = mat4(
        .9979, -.0645, 1.8, 5.7654, .6215, .7834, 2.43, 5.8609,
        .8206, -.5715, 3.281, 4.6982, -.0474, .9989, 4.429, 4.4723);
      // Across the threads before they are folded, and across the beam in the picture.
      const vec2 $ACROSS = vec2(-.7963, -.6049), $BEAM = vec2(.6216, .7833);
      // What makes each thread strong or weak. In eight groups, chosen for seed 0.
      const mat2x4 $STRONG = mat2x4(4319609., 12399558., 11226194., 15588808.,
        549236., 15567723., 8878452., 1833906.);

      /** From the color of the bend at 0 to the one of the threads at 1, as metal that cools. */
      vec3 $heated(float white) {
        vec3 middle = sqrt($bend) * .8;
        return white < .5 ? mix($bend * 1.5, middle, 2. * white) : mix(middle, $thread, 2. * white - 1.);
      }

      /**
       * Light of one thread at \`r\` from it: rgb. The odd ones leave with \`gone\`, 0 to 1. \`t\` goes along it, and
       * \`white\` is 0 where it turns and 1 once it has cooled down.
       */
      vec3 $strand(float id, float r, float soft, float gone, float many, float t, float s, float white) {
        float n = id * many;
        int group = int(n) & 7;
        float strong = random1(hashCell(vec2(n, $STRONG[group >> 2][group & 3]), $seed(1)));
        vec2 dice = random2(hashCell(vec2(n, 7.), $seed(2)));
        float peak = pow(strong, 6.), light = .13 * strong + 3.6 * peak;
        if (mod(id, 2.) > .5) light *= 1. - gone;
        // Each one starts at its own place, thin as a hair.
        float start = .44 - $length + .2 * dice.x;
        light *= ramp(t, start, start + .24);
        // A pulse of light runs along it: it comes at once and takes long to leave.
        float w = fract(2. * $flow * uPhase - 1.1 * t + .22 * sin(11. * s) + .3 * dice.y), left = 1. - w;
        float run = ramp(w, 0., .09) * left * left * left;
        light *= .4 + 3.2 * run;
        float fall = 1. + r * r / (.8 * soft * soft);
        light /= fall * fall;
        // The strong ones are the first to turn white. In between there is no pink: they go through a lighter color.
        return light * $heated(white * mix(ramp(light, -.25, .5), 1., .8 * white * white));
      }

      vec3 $field(vec2 uv) {
        // On a phone it is somewhat smaller, so that both sides of the bend fit.
        float turn = 6.2831853 * uPhase, tall = uFrame.y / (1. + .3 * ramp(uFrame.y, 1., 2.));
        mat2 spin = mat2(cos($tilt), -sin($tilt), sin($tilt), cos($tilt));
        const vec2 home = vec2(-.2311, .2);
        vec2 p = spin * (uv - $place) * uFrame / tall + home, hand = spin * (uPointer.xy - $place) * uFrame / tall + home;
        float away = length(p - home);
        // The pointer is a comb: it spreads the threads around it. \`way\` says how all this stretches the plane.
        vec2 v = p - hand;
        float comb = .5 * $pointer * uPointer.z * exp(-dot(v, v) / .0484);
        p = hand + v * (1. - comb);
        const mat2 frame = .8 * mat2(.87758, -.47943, .47943, .87758);
        mat2 way = frame * (mat2(1. - comb) + outerProduct(v, v) * (2. * comb / .0484));
        vec2 q = frame * (p - vec2(.07, .13)) + vec2(.016, .256);
        for (int i = 0; i < 4; i++) {
          vec4 fold = $FOLDS[i];
          vec2 n = vec2(-fold.y, fold.x);
          float at = fold.z * dot(q, fold.xy) + fold.w + (i == 1 ? .05 * sin(turn) : 0.);
          q += n * 1.8 / fold.z * sin(at);
          way += outerProduct(n, fold.xy * way) * 1.8 * cos(at);
        }
        float s = dot(q, $ACROSS) + .1318, t = dot(q, vec2(-$ACROSS.y, $ACROSS.x)), wide = .38 * $width;
        float beam = exp(-s * s / (wide * wide)) * ramp(t, .93, .8);
        if (beam < .003 || t < .44 - $length) return vec3(0.);

        // When they pack closer than the pixels can hold, every other thread leaves.
        vec2 slope = $ACROSS * way;
        float steep = max(length(slope), 1e-4), gap = .0085 * $spacing;
        float x = s / gap, soft = uPx / tall * steep / gap, haze = .005 * ramp(soft, .05, .5) * ramp(t, .44 - $length, .8 - $length);
        float level = max(log2(soft / .17), 0.), many = exp2(floor(level)), gone = level - floor(level);
        x /= many;
        soft /= many;
        float straight = ramp(abs(dot(slope, $BEAM)) / steep, .55, .99), white = straight * (.64 + .36 * ramp(away, .05, .5));
        // The one next to it too, or a strong one would end in a hard edge.
        float id = floor(x + .5), r = x - id, side = r < 0. ? -1. : 1.;
        vec3 line = $strand(id, r, soft, gone, many, t, s, white) + $strand(id + side, r - side, soft, gone, many, t, s, white);
        line += haze * $heated(.35 * white);
        float heat = pow(steep / 4., 1.4);
        heat /= 1. + .1 * heat;
        // The bend is the center of the picture: the arms lose their light as they leave it.
        vec3 light = 5.6 * line * beam * heat * (.6 + .6 * exp(-away * away / .5));
        light *= 1. + (1.2 + 1.6 / heat) * (1. - straight);
        return light / (1. + .28 * max(light.r, max(light.g, light.b)));
      }

      vec4 $main(vec2 uv) {
        // Twice in each pixel. The brighter one weighs less, so that the hottest threads keep a clean edge.
        vec3 a = $field(uv + .25 / uSize), b = $field(uv - .25 / uSize);
        vec2 weight = 1. / (1. + vec2(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b))));
        return vec4((a * weight.x + b * weight.y) / (weight.x + weight.y), 1.);
      }`,
        },
        ...pyramid({ levels: 5, first: "vec4 $main(vec2 uv) { return shrink($picture, uv); }", wide: ".6" }).map((pass) => pass.name === "down0" ? { ...pass, reads: { picture: "threads" } } : pass),
    ],
    reads: { threads: "threads", glow: "up0" },
    glsl: `vec4 $background(vec2 uv) {
    vec3 light = texture($threads, uv).rgb + .07 * spread($glow, uv).rgb;
    // The color holds, and only the strongest light goes to white.
    float top = max(light.r, max(light.g, light.b));
    light = 1. - exp(-mix(light, vec3(top), .6 * ramp(top, 1.2, 6.)));
    return vec4(max(light - .0012, 0.), 1.);
  }`,
});
