import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/** The light that comes from `look`, with the sun at `sun`. All of them with y up. */
const SKIES = {
    clear: `
    // The air is a share of the three lights, and pure black has none to share.
    vec3 light = sky(look, sun, max($colors(.7), .002), $haze);
    // Thin clouds, very far.
    vec2 far = look.xz / (look.y + .12);
    float cloud = ramp(fbm2(far * vec2(.35, 1.1) + .5 * noise2(far * .6, $seed(5), turn).x, 5, .52, $seed(4), turn, 0.).x, .02, .32);
    return mix(light, sqrt(light * $colors(1.)), .45 * cloud * ramp(look.y, .01, .12));`,
    overcast: `
    vec2 far = look.xz / (look.y + .22);
    float cloud = fbm2(far * vec2(.5, .8) + .5 * noise2(far * .6, $seed(5), turn).x, 5, .52, $seed(4), turn, 0.).x;
    // Where the sun would be, the cloud is thinner.
    float glow = exp(-3.5 * (1. - dot(look, sun)));
    vec3 light = mix($colors(.7), $colors(1.), clamp(.75 * glow + 2.2 * cloud * ramp(look.y, .0, .25) + .4 * exp(-9. * look.y), 0., 1.));
    return light;`,
    moon: `
    vec3 light = mix($colors(.7) * .9, $colors(.7) * .22, ramp(look.y, -.02, .55));
    float near = max(dot(look, sun), 0.);
    return light + $colors(.7) * 1.6 * pow(near, 8.) + mix($colors(.7), $colors(1.), .4) * .35 / (1. + 260. * (1. - near));`,
};
/** What is drawn of the sun itself, at `off` short sides from its middle, and in `lamp` the light that it sends to the water. */
const SUNS = {
    clear: `
    vec3 lamp = 2. * $colors(1.) * sunlight(max(sun.y, .02), max($colors(.7), .002), .4 * $haze);
    light = $glare(light, pow(lamp, vec3(.4)) * (5. * ramp(length(off), .03, .022) + .5 * exp(-length(off) / .05)));`,
    overcast: "",
    moon: `
    vec3 lamp = .5 * $colors(1.);
    light += stars(p, .35, $seed(6), turn, uTexel) * ramp(uv.y, $horizon, $horizon + .4) * .6;
    light += $colors(1.) * softDisc(off, .034, .002) * (.85 + .4 * noise2(off * 34., $seed(7), 0.).x);`,
};
/** Shared by the picture of the sky and the water. */
const VIEW = `
  const float $LENS = 1.15;
  /** The way to the sun: where it is in the picture says how high it stands. */
  vec3 $sunWay() {
    vec2 at = ($sun - vec2(.5, $horizon)) * uFrame;
    // Under the horizon it is not seen, only how late it is: the same on a tall screen.
    return normalize(vec3(at.x, max(at.y, at.y / uFrame.y), $LENS));
  }
`;
/**
 * The sea from a few meters above it. The large waves are a relief: the look goes on until it meets one, so
 * a crest hides what is behind and stands out against the sky. Over them go the small ones, only as slope.
 *
 * Far away the waves are smaller than a pixel. They are not drawn, but how steep they were is kept, and it
 * makes the shine wider: that is the smooth path of light that the sun leaves up to the horizon.
 *
 * Crests are sharp and troughs wide, as in water that moves. The idea of keeping the lost slope comes from
 * Bruneton et al., "Real-time Realistic Ocean Lighting", 2010; the code is our own.
 */
export default defineBackground({
    label: "Ocean",
    about: "Open sea up to the horizon, with waves that come towards you and the sun broken into sparks on them.",
    family: "Sky and Water",
    version: 2,
    loop: 40,
    still: 8,
    controls: {
        state: main(percent("Sea state", 30)),
        swell: number("Swell length", { unit: "m", min: 5, max: 80, default: 26, step: 1 }),
        ripples: percent("Ripples", 45),
        foam: percent("Foam", 8),
        horizon: main(percent("Horizon", 44, 90, 10)),
        sun: main(point("Sun", 68, 50)),
        haze: percent("Haze", 32),
        over: choice("Sky", { clear: "Clear", overcast: "Overcast", moon: "Moon" }, "clear"),
        colors: palette("Deep water, crest, air, light", [[0, "#04161f"], [0.35, "#1c6a70"], [0.7, "#6fa8ff"], [1, "#ffe9cf"]]),
    },
    variants: {
        "golden-calm": { label: "Golden Calm", tone: "light", values: {} },
        overcast: {
            label: "Overcast",
            tone: "light",
            values: {
                over: "overcast", state: 30, ripples: 55, foam: 0, horizon: 40, sun: [30, 80], haze: 60,
                colors: [[0, "#5b7078"], [0.35, "#8fa9a8"], [0.7, "#cfd6d9"], [1, "#fbfaf6"]],
            },
        },
        moonlight: {
            label: "Moonlight",
            tone: "dark",
            values: {
                over: "moon", state: 22, ripples: 35, foam: 0, horizon: 42, sun: [70, 68], haze: 30,
                colors: [[0, "#010409"], [0.35, "#0a2230"], [0.7, "#12233f"], [1, "#dfe8f7"]],
            },
        },
        "open-sea": {
            label: "Open Sea",
            tone: "dark",
            values: {
                state: 72, swell: 34, ripples: 70, foam: 60, horizon: 72, sun: [18, 91], haze: 25,
                colors: [[0, "#03202e"], [0.35, "#1f8a86"], [0.7, "#74abff"], [1, "#ffffff"]],
            },
        },
        "last-light": {
            label: "Last Light",
            tone: "dark",
            seed: 3,
            values: {
                state: 8, swell: 40, ripples: 14, foam: 0, horizon: 36, sun: [36, 28], haze: 30,
                colors: [[0, "#060a14"], [0.35, "#1b3346"], [0.7, "#86a4ff"], [1, "#ffd9c4"]],
            },
        },
    },
    passes: [
        {
            name: "air",
            size: 200,
            glsl: ({ over }) => `${VIEW}
      vec3 $light(vec3 look, vec3 sun, float turn) {${SKIES[over]}
      }
      vec4 $main(vec2 uv) {
        float aside = (uv.x - .5) * 2.4, up = uv.y * uv.y * 1.5707963;
        return vec4($light(vec3(sin(aside) * cos(up), sin(up), cos(aside) * cos(up)), $sunWay(), 6.2831853 * uPhase), 1.);
      }`,
        },
    ],
    reads: { air: "air" },
    glsl: ({ over }) => `${VIEW}
  /** Light over light: what is very bright burns to white instead of turning into a flat color. */
  vec3 $glare(vec3 light, vec3 more) { return 1. - (1. - min(light, 1.)) * exp(-more); }

  /** How much a surface sends back of what comes from ahead of it, seen from an angle with that cosine. */
  float $mirror(float facing, float power) { return .02 + .98 * pow(1. - facing, power); }

  /** The sky that way, from its picture. Half of it is for the first few degrees, where most of what is seen is. */
  vec3 $skyAt(vec3 look) {
    look = normalize(look);
    return textureLod($air, vec2(atan(look.x, look.z) / 2.4 + .5, sqrt(asin(clamp(look.y, 0., 1.)) / 1.5707963)), 0.).rgb;
  }

  // The large waves: in xy radians per meter, and then phase and height.
  vec4 $large[8];
  // Where the look goes for each meter that it falls, and from how high.
  vec3 $down;
  float $eye;
  /** Where the look has fallen that much: how far under the water it is, in yz the slope of the water and in w how fast it sinks. */
  vec4 $sea(float fall) {
    vec2 q = $down.xz * fall;
    vec3 sum = vec3(fall - $eye, 0., 0.);
    for (int i = 0; i < 8; i++) {
      vec4 wave = $large[i];
      float at = dot(wave.xy, q) + wave.z, crest = exp(1.3 * (sin(at) - 1.)) * wave.w;
      // Sharp above and wide below.
      sum += vec3(crest - .42 * wave.w, 1.3 * crest * cos(at) * wave.xy);
    }
    return vec4(sum, 1. + dot(sum.yz, $down.xz));
  }

  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase;
    vec2 p = (uv - vec2(.5, $horizon)) * uFrame;
    vec3 sun = $sunWay(), look = normalize(vec3(p, $LENS));
    vec3 light = $skyAt(look);
    vec2 off = p - ($sun - vec2(.5, $horizon)) * uFrame;${SUNS[over]}

    // Lengths in meters. The eye is higher when the sea is, or the waves would cover it.
    $eye = (2.6 + 3. * $state) * (1. + .8 * uScroll);
    float steep = .035 + .3 * $state * $state + .08 * $state, most = 0.;
    vec4 flatSea = ground(vec2(p.x, min(p.y, -.0006)), 1.5707963, $LENS) * $eye;
    // Far away a pixel is a long strip, and only waves that run along it would be left: a grid, and not a sea.
    vec2 ahead = normalize(flatSea.xy) * flatSea.w, right = vec2(max(flatSea.z, .3 * flatSea.w), 0.);
    float finest = 0.;
    // The relief is felt in steps, and what is shorter than one of them is left to the shine too.
    vec2 stride = ahead * max(1., .013 * steep * $swell * flatSea.y / ($eye * length(ahead)));
    for (int i = 0; i < 8; i++) {
      vec3 wave = waveOf(i, 8, $swell * vec2(1.25, .16), -1.35, .75, uLoop * .9, $seed(1));
      vec2 by = vec2(wave.x * right.x, dot(wave.xy, stride));
      float seen = exp(-.25 * dot(by, by)), high = steep * (i < 4 ? .8 : .62) * seen / length(wave.xy);
      $large[i] = vec4(wave, high);
      finest += .16 * steep * steep * (1. - seen * seen);
      most += .58 * high;
    }

    vec3 shown = vec3(0.);
    // One look is enough, but where a crest ends inside the pixel it takes five, or its edge would be a stair.
    for (int side = 0; side < 5; side++) {
      look = normalize(vec3(p + .2 * float((side + 2) % 5 - 2) * uTexel, $LENS));
      // Down the look, from where the highest crest could be to under the lowest trough.
      $down = look / max(-look.y, .0006);
      float pixel = $down.z * uTexel / $LENS, pace = 1.6 * most / 43., at = $eye - most, before = at, lost = finest;
      bool crest = false;
      vec4 sea;
      for (int i = 0; i < 80; i++) {
        sea = $sea(at);
        if (sea.x > 0.) break;
        if (sea.w < 0. && sea.x > -2. * pixel * at) crest = true;
        before = at;
        // Short steps close to the water, or a low fold is met by one pixel and missed by the next.
        at += clamp(-.35 * sea.x, (.15 + .01 * float(i)) * pace, pace);
      }
      // Then as near as needed: from so low, a hand's width of error is a whole ripple.
      for (int i = 0; i < 7; i++) {
        float next = .5 * (before + at);
        vec4 now = $sea(next);
        if (now.x > 0.) { at = next; sea = now; } else before = next;
      }
      at -= sea.x / max(sea.w, .3);
      // Two pixels further, the water is not where its slope said: a top or a fold.
      pixel *= at;
      if (abs($sea(at + 2. * pixel / max(sea.w, .02)).x - 2. * pixel) > .5 * pixel) crest = true;
      vec2 q = $down.xz * at, slope = sea.yz;
      float up = $eye - at, far = at * length($down);

      // The wind draws the small ones, in patches.
      float gust = .35 + .9 * ramp(noise2(q * vec2(.05, .02), $seed(3), turn).x, -.35, .4);
      // Bent a little, so that no two crests meet twice in the same way.
      vec2 bent = q + .9 * noise2(q * .25, $seed(12), turn) + .16 * noise2(q * 1.7, $seed(13), turn);
      float chop = (.06 + .144 * $state) * gust, fine = (.03 + .22 * $ripples) * gust;
      vec4 middle = waves(bent, 12, $swell * vec2(.22, .025), -1.2, 1.1, uLoop * .9, $seed(8), right, ahead);
      vec4 small = waves(bent, 14, vec2(.75, .06), -1.2, 1.4, uLoop * .9, $seed(9), 1.7 * right, 1.7 * ahead);
      slope += chop * middle.yz + fine * small.yz;
      lost += chop * chop * middle.w + fine * fine * small.w;

      vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));
      // A ripple that looks the other way is hidden by the one in front.
      float facing = -dot(normal, look), rough = sqrt(lost);
      normal = normalize(normal - .5 * look * (sqrt(facing * facing + .03) - facing));
      facing = max(-dot(normal, look), .02);
      // How much is mirror and how much is water. A rough sea never gets to be all mirror.
      float back = $mirror(facing, 5. * exp(-2. * rough)) / (1. + 9. * rough);
      vec3 bounce = reflect(look, normal);
      bounce.y = .5 * (bounce.y + sqrt(bounce.y * bounce.y + .004)) + .5 * rough * (1. - facing);
      vec3 water = $skyAt(bounce) * back;

      // Light that comes out of the water: little from the deep, and more through a thin crest.
      float day = luma(textureLod($air, vec2(.5, .75), 0.).rgb), rise = up / max(.45 * most, .05), thin = max(.5 + .5 * rise, 0.);
      vec3 body = mix($colors(0.), $colors(.35), min(.15 + thin * thin * (.35 + length(slope)), 1.));
      water += (1. - back) * body * min(.25 + 1.2 * day, 1.);

      float white = 0.;
      if ($foam > 0.) {
        float wide = 1.7 * max(right.x, .4 * length(ahead));
        vec2 lace = fbm2(bent * vec2(1.7, 1.1), 6, .7, $seed(10), 2. * turn, wide);
        // It is born on the crest and slides down its face in threads. Far away they are seen as less of it.
        float broken = rise + 1.1 * lace.x - 1.25 + 1.3 * $foam;
        white = ramp(broken, 0., .5) * mix(ramp(abs(lace.y), .16, .0), 1., ramp(broken, .5, 1.3)) / (1. + 9. * wide);
        water = mix(water, $colors(1.) * (.25 + .75 * day), min(white, .9));
      }

      ${over === "overcast" ? "" : `
      // The sun: how much of the water under the pixel has the slope that sends it here.
      vec3 middleWay = normalize(sun - look);
      vec2 miss = -middleWay.xz / middleWay.y - slope;
      float spread = 2. * lost + .0012, path = exp(-dot(miss, miss) / spread) / (3. * spread);
      float turned = $mirror(-dot(middleWay, look), 5.);
      water = $glare(water, lamp * ramp(sun.y, -.03, .02) * min(path * turned * .1 / (facing + .06), 8.) * (1. - white));`}

      // Air between here and there.
      water = mix($skyAt(vec3(look.x, .004, look.z)), water, exp(-far * (.0002 + .012 * $haze * $haze)));
      shown += .2 * water;
      if (!crest && side == 0) { shown = water; break; }
    }
    return vec4(mix(shown, light, edge(p.y, uTexel)), 1.);
  }`,
});
