import { choice, defineBackground, main, number, palette, percent } from "../../engine/contract.js";
/** What stands on the ground, over `shown`: light multiplied by what it covers of the pixel, `near` of which is ground. */
const STYLES = {
    // Balls: each one is a true circle in the picture, wherever the look met the hill.
    dots: `
    float r = .5 * $size * space / at * (.4 + .6 * tone);
    // How much of the ground they hide on average, for where they are too many to be told apart.
    float full = min(3.1415927 * r * r * area / (space * space * uTexel * uTexel), 1.);
    float told = ramp(space / length(ahead), .2, .7) * ramp(space / length(right), 1.8, 3.6);
    vec3 dots = shown * near;
    float hidden = near;
    if (told > 0.) {
      float row = floor(q.y / space);
      for (int i = 0; i < 12; i++) {
        // Each row starts a golden step further, or they would all point at the horizon.
        float z = row + 3. - float(i / 2), shift = fract(z * .618034);
        vec2 own = vec2(floor(look.x / look.z * z - shift) + float(i & 1) + shift, z) * space;
        vec4 here = $land(own);
        vec3 ball = vec3(own.x, here.x + .3 * $size * space - 1., own.y);
        float deep = dot(ball, front) / $LENS;
        vec2 to = p - vec2(ball.x, dot(ball, top)) / deep;
        float lit = $tone(here), round = .5 * $size * space / deep * (.4 + .6 * lit), wide = max(round, .8 * uTexel);
        float cover = ramp(length(to) - wide, .8 * uTexel, -.8 * uTexel) * round * round / (wide * wide);
        // Those behind the top of a hill are not seen.
        cover *= ramp(-dot(vec3(-here.y, 1., -here.z), ball) / length(ball), -.03, .1);
        dots = mix(dots, $dye(lit + .22 * dot(to, vec2(.5, .8)) / wide, own.y), cover);
        hidden += (1. - hidden) * cover;
      }
    }
    return mix(vec4(mix(shown, $dye(tone, q.y), full), 1.) * near, vec4(dots, hidden), told);`,
    // A net of two families of lines.
    mesh: `
    vec2 cell = abs(q / space - floor(q / space + .5)) * space, print = vec2(length(vec2(right.x, ahead.x)), length(vec2(right.y, ahead.y)));
    float wide = 1.6 * $size * uPx / uTexel;
    vec2 drawn = vec2(line(cell.x, wide * print.x, print.x), line(cell.y, wide * print.y, print.y));
    vec2 told = vec2(detailFade(2. * print.x / space), detailFade(2. * print.y / space));
    drawn = mix(min(wide * print / space, .2), drawn, told);
    return vec4(mix(shown, $dye(tone, q.y), over(drawn.x, drawn.y)), 1.) * near;`,
};
/**
 * Hills of dots seen from above them. The hills are worked out once in a small picture of the ground, which
 * has more room for what is near, and the look walks over it. Where it passes close to the top of a hill, that
 * top is also drawn, as much as it covers of the pixel, so no hill ends in stairs.
 *
 * Far away the dots are finer than the pixel. There the mean of what they cover is drawn instead: many
 * behind each other on a crest, few on a slope that looks at the eye.
 */
export default defineBackground({
    label: "Point Terrain",
    about: "Slow hills made of points or of a fine net, seen in perspective until they melt into the haze.",
    family: "Line",
    version: 1,
    loop: 30,
    still: 9,
    controls: {
        density: main(number("Spacing", { unit: "px", min: 6, max: 80, default: 13, step: 0.5 })),
        size: number("Point size", { unit: "%", min: 5, max: 100, default: 34, step: 1 }),
        relief: main(percent("Relief", 60)),
        scale: number("Hill size", { unit: "%", min: 30, max: 250, default: 100, step: 1 }),
        tilt: main(number("Camera tilt", { unit: "°", min: 40, max: 86, default: 79, step: 1 })),
        style: choice("Style", { dots: "Dots", mesh: "Mesh" }, "dots"),
        fade: percent("Fade", 50),
        pointer: percent("Pointer", 0),
        colors: palette("Sky, haze, shade, light", [[0, "#020409"], [0.33, "#0a1f2c"], [0.66, "#0c3a50"], [0.84, "#3fb0c4"], [1, "#f4ffff"]]),
    },
    variants: {
        "data-sea": { label: "Data Sea", tone: "dark", seed: 2, values: {} },
        survey: {
            label: "Survey",
            tone: "light",
            seed: 4,
            values: {
                style: "mesh", density: 26, size: 60, relief: 55, scale: 130, tilt: 76, fade: 48,
                colors: [[0, "#f7f5ef"], [0.33, "#e9e7e0"], [0.66, "#1f3a55"], [1, "#b9c0c2"]],
            },
        },
        "wide-swell": {
            label: "Wide Swell",
            tone: "dark",
            seed: 3,
            values: {
                density: 44, size: 80, relief: 80, scale: 170, tilt: 74, fade: 42,
                colors: [[0, "#0f0614"], [0.33, "#3a1230"], [0.66, "#5a1638"], [0.84, "#e2573f"], [1, "#ffdf9e"]],
            },
        },
        stipple: {
            label: "Stipple",
            tone: "light",
            seed: 4,
            values: {
                density: 9, size: 80, relief: 62, scale: 120, tilt: 84, fade: 42,
                colors: [[0, "#f3ede1"], [0.33, "#e8dfce"], [0.66, "#d3c4aa"], [0.84, "#7d6550"], [1, "#1d110b"]],
            },
        },
        overlook: {
            label: "Overlook",
            tone: "dark",
            seed: 2,
            values: {
                density: 10, size: 50, relief: 62, scale: 85, tilt: 56, fade: 34,
                colors: [[0, "#050403"], [0.33, "#17110a"], [0.66, "#3d2408"], [0.84, "#e0912a"], [1, "#fff0c4"]],
            },
        },
    },
    passes: [
        {
            name: "land",
            size: 512,
            glsl: `
      const float $LENS = 1.2;
      /** Large hills, small ones on them and wide plains without either. They grow with the distance: low at the feet of the eye. */
      float $tall(vec2 at) {
        float turn = 6.2831853 * uPhase;
        vec2 q = (at + vec2(0., 5. * uScroll)) / (2.6 * $scale * (1. + .025 * at.y));
        float sum = (noise2(q, $seed(1), turn).x + .38 * noise2(q * 2.3, $seed(2), turn).x) * (1. + 1.5 * noise2(q * .43, $seed(3), turn).x);
        // What goes down is flatter than what goes up.
        float land = .4 * $relief * (.5 + .5 * min($scale, 1.)) * (at.y + .6) / (at.y + 4.) * (1. + .025 * at.y) * log(1. + exp(9. * sum - .3));
        // The hand lifts the ground under it.
        vec2 hand = centered(uPointer.xy);
        float down = max($LENS * cos($tilt) - hand.y * sin($tilt), .06);
        vec2 way = at - vec2(hand.x, $LENS * sin($tilt) + hand.y * cos($tilt)) / down;
        return land + .5 * $pointer * uPointer.z * exp(-dot(way, way) / (.12 + .1 / (down * down)));
      }
      vec4 $main(vec2 uv) {
        float z = .4 * exp(4.8 * uv.y), step = .006 * z, high;
        vec2 at = vec2((uv.x - .5) * uFrame.x * z, z - .6);
        high = $tall(at);
        return vec4(high, (vec2($tall(at + vec2(step, 0.)), $tall(at + vec2(0., step))) - high) / step, 1.);
      }`,
        },
    ],
    reads: { ground: "land" },
    glsl: ({ style }) => `
  const float $LENS = 1.2;
  /** The ground at a place, to the right and ahead: its height, with the eye at 1, and its slope. */
  vec4 $land(vec2 q) {
    float z = max(q.y + .6, .4);
    return textureLod($ground, vec2(q.x / (z * uFrame.x) + .5, log(z / .4) / 4.8), 0.);
  }

  /** How far over the ground the look passes there. */
  float $over(vec3 look, float at) { return 1. + look.y * at - $land(look.xz * at).x; }

  /** The light on a hill, 0 to 1. The sun is low, behind the hills and to the right. */
  float $tone(vec4 land) {
    vec3 normal = normalize(vec3(-land.y, 1., -land.z));
    return ramp(dot(normal, vec3(.72, .42, .55)) + .22 * land.x, .18, .92);
  }

  /** How much is seen through the air up to there. */
  float $clear(float z) { return exp(-.012 * exp2(5. * $fade) * max(z - 1., 0.)) * ramp(z, 44., 18.); }

  /** The color of what is drawn, with that light on it and that far away. */
  vec3 $dye(float tone, float z) {
    return mix($colors(.33), $colors(.66 + .34 * clamp(tone, 0., 1.)), $clear(z));
  }

  /** The hill, \`at\` lengths of the look away. */
  vec4 $hill(vec2 p, vec3 look, vec3 front, vec3 top, float at, float near, float space) {
    vec2 q = look.xz * at;
    vec4 land = $land(q);
    vec3 normal = vec3(-land.y, 1., -land.z);
    float tone = $tone(land), meets = min(dot(normal, look), -.02 * length(normal));
    // How far apart on the ground are this pixel and the next, to the right and up.
    vec2 right = uTexel * at * (vec2(1., 0.) - look.xz * normal.x / meets);
    vec2 ahead = uTexel * at * (top.xz - look.xz * dot(normal, top) / meets);
    float area = abs(right.x * ahead.y - right.y * ahead.x);
    vec3 shown = mix($colors(.33), mix($colors(0.), $colors(.66 + .34 * tone), .1), $clear(q.y));${STYLES[style]}
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    vec3 front = vec3(0., -cos($tilt), sin($tilt)), top = vec3(0., sin($tilt), cos($tilt));
    vec3 look = vec3(p.x, 0., 0.) + p.y * top + $LENS * front;
    float space = $density * uPx / max($LENS * cos($tilt) + .22 * sin($tilt), .2);

    vec3 sky = mix($colors(0.), $colors(.33), exp(-3.5 * max(p.y - $LENS / tan($tilt), 0.)));
    vec4 sum = vec4(0.);
    // Down the look, which feels its way: long steps high over the ground and short ones close to it.
    float at = .25, before = at, start = at, gap = 1., last = 1., older = 1.;
    for (int i = 0; i < 120 && at * look.z < 45.; i++) {
      older = last;
      last = gap;
      gap = $over(look, at);
      if (gap < 0.) {
        for (int j = 0; j < 7; j++) {
          float middle = .5 * (before + at);
          if ($over(look, middle) < 0.) at = middle; else before = middle;
        }
        sum += (1. - sum.a) * $hill(p, look, front, top, at, 1., space);
        break;
      }
      // The look came close to a top and goes on over it. Where exactly, or the edge would be dashed.
      if (last < older && last <= gap && last < .06 * before + .7 * $size * space) {
        float a = start, b = at;
        for (int j = 0; j < 9; j++) {
          float third = .382 * (b - a);
          if ($over(look, a + third) < $over(look, b - third)) b -= third; else a += third;
        }
        float crest = .5 * (a + b), past = $over(look, crest);
        if (past < .5 * uTexel * crest + .7 * $size * space) {
          sum += (1. - sum.a) * $hill(p, look, front, top, crest, clamp(.5 - past / (crest * uTexel), 0., 1.), space);
          if (sum.a > .99) break;
        }
      }
      start = before;
      before = at;
      at += clamp(.7 * gap, .025 * at, .12 * at);
    }
    return vec4(sum.rgb + (1. - sum.a) * sky, 1.);
  }`,
});
