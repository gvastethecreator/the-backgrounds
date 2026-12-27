import { choice, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/** Reads a volume that is kept in a picture, floor by floor. Each texel has two floors in a row, so one read is enough. */
const VOLUME = `
  vec2 $volume(sampler2D from, vec3 at, vec2 tile) {
    float low = floor(at.z);
    vec4 two = textureLod(from, (at.xy + vec2(mod(low, 8.), floor(low / 8.)) * tile) / vec2(textureSize(from, 0)), 0.);
    return mix(two.xz, two.yw, at.z - low);
  }
`;
const BUMPS = `
  /** Bumps like those of a cauliflower, 0 in the creases and 1 on top, and in y soft lumps. They repeat every 1. */
  vec2 $bumps(vec3 p) {
    p -= floor(p);
    return $volume($bump, vec3(1. + 62. * p.xy, 64. * p.z), vec2(64.));
  }
`;
const SHAPE = (kind) => `${VOLUME}
  const vec2 $TILE = vec2(128., 64.);
  /** From the box of the cloud, 2 wide, 1 tall and 2 deep, to its volume. A layer goes on for ever. */
  vec3 $spot(vec3 p) {
    p = p * vec3(.5, 1., .5) + vec3(.5, 0., .5);
    ${kind === "heap" ? "" : "p.xz -= floor(p.xz);"}
    p = clamp(p, 0., .9999);
    return vec3(.5 + p.xy * vec2(127., 63.), 127. * p.z);
  }
`;
/** The place of a texel of the volume in the box of the cloud, and one floor further. */
const FLOORS = `
      vec2 at = floor(gl_FragCoord.xy), tile = floor(at / vec2(128., 64.));
      if (max(at.x, at.y) > 1023.) return vec4(1.);
      vec3 p = vec3((at - tile * vec2(128., 64.)) / vec2(63.5, 63.), (tile.x + tile.y * 8.) / 63.5) - vec3(1., 0., 1.), after = p + vec3(0., 0., 1. / 63.5);`;
const WAYS = (kind) => `
  const float $LENS = 1.7;
  /** The place of the picture that is at the height of the eye. */
  float $level() { return ${{ heap: "0.", sea: "max($place.y, .3)", roof: "min($place.y, .6)", city: "max($place.y, .3)" }[kind]}; }
  vec3 $lookOf(vec2 uv) { return normalize(vec3((uv - vec2(.5, $level())) * uFrame, $LENS)); }
  vec3 $sunWay() {
    vec2 at = ($sun - vec2(.5, $level())) * uFrame;
    ${kind === "roof" ? "at.y = min(at.y, .12);" : ""}
    return normalize(vec3(at, mix(-.6, $LENS, $behind)));
  }
`;
const VIEW = (kind) => `${WAYS(kind)}
  /** The light of the air that way. */
  vec3 $air(vec3 look, vec3 sun) {
    ${kind === "city" ? "" : "float near = 1. - dot(look, sun);"}
    ${kind === "roof" ? `
    // Under a storm it only gets light where the sun comes in, and rain hangs from the cloud.
    vec2 side = look.xy / look.z;
    float turn = 6.2831853 * uPhase, fall = side.x + .35 * side.y;
    float rain = .5 + .2 * sin(11. * fall + 2. * sin(4.3 * fall + turn)) + .13 * sin(27. * fall + 3. * sin(7.1 * fall - turn));
    vec3 light = mix($colors(.7), $colors(.35), exp(-7. * (1. - dot(normalize(look.xz), normalize(sun.xz)))) * clamp(1.25 - .7 * rain, 0., 1.));
    light *= 1. - .3 * rain * exp(-9. * max(look.y, 0.));` : `
    float at = 1. - exp(-3.6 * max(look.y, 0.));
    vec3 light = vec3(0.);
    ${kind === "city" ? "" : `// Next to the sun it has the colors of the horizon.
    at *= 1. - .9 * exp(-5.5 * sqrt(max(near, 0.))) * $behind;`}
    // Several colors in a row, or the corners of the palette would show as lines.
    for (int i = 0; i < 6; i++) light += $colors(clamp(.29 + .35 * at + .024 * float(i), .35, .7)) / 6.;`}
    return ${kind === "city" ? "light" : "light + (1. - light) * $colors(1.) * (.2 * exp(-14. * near) + .8 * exp(-70. * near)) * $behind"};
  }
  ${kind === "heap" ? "" : `
  /** How much is seen of what is that far: the air of a layer hides little near and all of it at the end. */
  float $clear(float far) { return exp(-(.01 + .2 * $haze * $haze) * far * (1.2 + .12 * far)); }
  /** Where the eye is over a layer, which goes on for ever, and the place in front of it that was asked. */
  vec3 $eye() { return vec3(60. * random2($seed(7)), ${kind === "roof" ? "1.1 + .3 * uFrame.y * uFrame.y / $size" : ".85 + .3 / $size"}).xzy; }
  vec2 $spotOf(vec2 p, float far) { return p - $eye().xz - vec2(($place.x - .5) * uFrame.x * far / $LENS, far); }`}
  ${kind === "city" ? `
  /** The light of the towns under the cloud: a large one where it was asked, and others of any size around and farther. */
  float $towns(vec2 p) {
    float sum = 0.;
    for (int i = 0; i < 14; i++) {
      vec3 a = random3(hashCell(vec2(i, 3), $seed(6)));
      vec2 off = $spotOf(p, 3.2 + .7 * float(i)) - vec2((a.x - .5) * float(i) * 1.1, 0.);
      float wide = i == 0 ? .5 : .12 + .4 * a.y * a.y;
      sum += (i == 0 ? 1.2 : .5 + .8 * a.z) * exp(-dot(off, off) / (wide * wide));
    }
    return sum;
  }` : ""}
`;
/** Balls over balls: a column that grows from the base, and on each of its balls some smaller ones. */
const TOWER = `
      float $join(float a, float b, float soft) {
        float near = max(soft - abs(a - b), 0.) / soft;
        return min(a, b) - near * near * soft * .25;
      }
      float $tower(vec3 p, float wide, float tall, uint seed, float far) {
        for (int i = 0; i < 5; i++) {
          vec3 a = random3(hashCell(vec2(i, 0), seed)) - .5;
          float up = float(i) / 4., r = wide * (1. - .45 * up) * (1. + .4 * a.z);
          vec3 c = vec3(.7 * wide * a.x + .12 * tall * up, .25 * wide + tall * up, .7 * wide * a.y);
          float body = length(p - c) - r;
          if (body < far + r) {
            far = $join(far, body, .4 * r);
            for (int j = 0; j < 7; j++) {
              vec3 b = random3(hashCell(vec2(j, i + 1), seed)), way = normalize(vec3(b.x - .5, .7 * b.y - .15, b.z - .5));
              float small = r * (.3 + .3 * fract(b.y * 7.));
              far = $join(far, length(p - c - way * r) - small, .3 * small);
            }
          }
        }
        return far;
      }`;
/** One large cloud in the front half of the box, and in the other half three small ones for far away. */
const HEAP = `
        if (p.z < .5) {
          // A body that fills what is left between the towers.
          far = .2 * (length((p - vec3(0., .2, -.25)) / vec3(.62, .2, .34)) - 1.);
          for (int i = 0; i < 6; i++) {
            vec3 a = random3(hashCell(vec2(i, 0), $seed(1)));
            // The first one is the tallest, and the others go down on both sides.
            float side = float(i + 1 >> 1) * (i % 2 == 0 ? .2 : -.2), low = abs(side) / .6;
            far = $tower(p - vec3(side * (.9 + .3 * a.x) + .15 * (a.z - .5), .1, -.25 + .5 * (a.y - .5)), mix(.23, .12, low), mix(.5, .02, sqrt(low)) * (.7 + .5 * a.y), $seed(10 + i), far);
          }
        } else {
          for (int i = 0; i < 9; i++) {
            vec3 a = random3(hashCell(vec2(i, 1), $seed(1)));
            far = $tower(p - vec3((float(i / 3) - 1.) * .66 + .16 * float(i % 3 - 1) + .06 * (a.x - .5), .05, .75 + .1 * (a.y - .5)), .05 + .04 * a.z, .16 * a.y * a.y * a.y, $seed(20 + i), far);
          }
        }
        far -= (p.z < .5 ? .15 : .05) * ($bumps(q * .8).x - .5) + .06 * rough * ($bumps(q * 1.7 + .4).x - .5);
        rough *= .25 + .75 * ramp(p.y, .1, .6);
        // They all begin at the same height.
        return vec2(-$join(-far, p.y - .06 + .03 * $bumps(q * 1.1).y, .05), rough);`;
/** A layer of them without end. */
const LAYER = `
        vec2 cell = floor((p.xz + 1.) * 2.5);
        for (int i = 0; i < 9; i++) {
          vec2 near = cell + vec2(i % 3, i / 3) - 1.;
          vec3 a = random3(hashCell(mod(near, 5.), $seed(1)));
          vec2 foot = (near + .15 + .7 * a.xy) * .4 - 1.;
          far = $tower(p - vec3(foot.x, .12, foot.y), .12 + .1 * a.z, .45 * a.y * a.y * a.y, hash(uvec2(mod(near, 5.)) + $seed(2)), far);
        }
        far = $join(far, p.y - .2, .12);
        return vec2(far - .12 * ($bumps(q).x - .5) - .07 * rough * ($bumps(q * 2. + .4).x - .5), rough * (.4 + .6 * ramp(p.y, .15, .5)));`;
/** The light of a point in the cloud. */
const SHINE = (kind) => `
      vec3 $shine(vec3 p, vec3 at, vec3 found, vec3 sun, float facing, float wide) {
        vec2 lamp = $volume($lit, $spot(p), $TILE);
        float near = .02 * ramp($edge(p + sun * .015, wide).x, .01, -.02) + .03 * ramp($edge(p + sun * .045, max(wide, .012)).x, .01, -.03);
        float deep = 60. * (lamp.x + near) * mix(.4, 2., $shadow);
        // The side that looks up and to the eye gets the light of the sky: that is what gives shape to the shadow.
        float fill = clamp(.5 + 2.2 * ($volume($mass, $spot(p + vec3(-.09, .15, -.13)), $TILE).x - found.z), 0., 1.);
        // Light that has bounced more goes deeper and forgets where it came from.
        vec3 way = exp(-deep * vec3(1., .25, .06)) * vec3(1.6, .5, .16) * vec3(1., vec2(mix(.6, 1.3, fill)));
        ${kind === "roof" ? `
        // The sun comes in by one opening, and a little by another over the head.
        vec2 off = $spotOf(at.xz, 3.2), high = $spotOf(at.xz, .9) + vec2(.6, 0.);
        way *= vec3(.06, .06, .02) + exp(-dot(off * off, vec2(.5, .3))) + vec3(.3, .25, .06) * exp(-1.5 * dot(high, high));` : ""}
        // Far away an edge is thinner than a pixel, and burns less.
        way.x *= exp(-150. * wide);
        float lit = ${kind === "city" ? "dot(way, vec3(1.))" : "way.x * (.5 * scatter(facing, .8) + .6 * scatter(facing, -.15)) + way.y * (.5 * scatter(facing, .45) + .5) + way.z"};
        // The creases are seen where the sun is. In the shadow there are only large soft masses.
        float crease = mix(.7, ramp(found.y, .2, .75), .25 + .75 * exp(-.2 * deep));
        ${kind === "city" ? `
        // The moon above, and the towns below: their light comes up where the layer is thin, first red and then gold.
        float glow = $towns(at.xz) * (.03 + pow(min(lamp.y * exp(7. * $lift), 1.), 1.5));
        return $colors(.35) * lit * .5 * mix(.6, 1., crease) + $colors(0.) * .5 * mix(.5, 1.1, crease) * mix(.45, 1.45, fill)
          + 3. * glow * pow($colors(1.), vec3(1.5 / (1. + glow)));` : `
        return $colors(1.) * lit * .8 * mix(.75, 1., crease) + $colors(0.) * (.36 + .64 * lamp.y) * mix(.5, 1.1, crease) * mix(.45, 1.45, fill);`}
      }`;
/** Where the wind takes each cloud in a loop: a layer moves as much as it takes to repeat. */
const WIND = {
    heap: "",
    sea: " + vec3(2. * uPhase, 0., 0.)",
    roof: " + vec3(0., 0., 2. * uPhase)",
    city: " + vec3(0., 0., 2. * uPhase)",
};
/** How deep its edge is: hard above, soft on the base of a cumulus and around the gaps over a city. */
const SOFT = {
    heap: ".012 + .09 * ramp(p.y, .3, .05)",
    sea: ".014",
    roof: ".014",
    city: ".014 + .12 * ramp($lift, .0, .25)",
};
const MARCH = (kind) => `${SHAPE(kind)}${BUMPS}${VIEW(kind)}
      // How much the layer has sunk there.
      float $lift = 0.;
      /**
       * How far outside the cloud a point is, with the small billows on it, in y how deep in a crease and in z the same as x
       * without them. \`wide\` is a pixel there.
       */
      vec3 $edge(vec3 p, float wide) {
        vec2 two = $volume($mass, $spot(p), $TILE);
        float far = two.x, bump = .5, rough = $billows * two.y;
        ${kind === "sea" || kind === "roof" ? "far = min(far, p.y - $lift - .02);" : ""}
        if (far < .16) {
          // The small ones rise faster.
          bump = mix(.5, $bumps(p * 2. - vec3(0., uPhase, 0.)).x, detailFade(30. * wide));
          // It comes in little by little, or it would leave crumbs in the air.
          far -= .33 * rough * (bump - .5) * ramp(far, .16, .0);
          if (far < .05 && wide < .012) {
            float fine = ($bumps(p * 7. - vec3(0., 2. * uPhase, 0.)).x - .5) * detailFade(60. * wide);
            far -= .12 * rough * fine * ramp(far, .05, .0);
            bump += .4 * fine;
          }
        }
        return vec3(far, bump, two.x);
      }
      ${SHINE(kind)}

      /** Goes through the cloud from \`t\` to \`end\`, and puts it behind what is already seen. */
      vec4 $through(vec4 seen, vec3 eye, vec3 look, vec3 sun, float t, float end, float away) {
        float left = 1. - seen.a, all = left, facing = dot(look, sun), pixel = uTexel / $LENS, turn = 6.2831853 * uPhase;
        if (t > end || left < .01) return seen;
        vec3 light = vec3(0.), color = light, air = ${kind === "heap" ? "$air(look, sun)" : "-log(1. - min($air(normalize(vec3(look.x, .004, look.z)), sun), .97)) / 1.35"};
        float before = 0., pace = 0.;
        for (int i = 0; i < 130; i++) {
          if (t > end) break;
          vec3 at = eye + look * t;
          // The large masses swell and shrink${kind === "heap" ? "" : ", and the wind takes the layer along"}.
          vec3 p = at + .02 * sin(5. * at.yzx + turn + vec3(0., 2., 4.))${WIND[kind]};
          ${kind === "heap" ? "" : `$lift = .05 * (sin(at.x * .83) + sin(at.z * .61 + .7 * at.x) + sin(at.z * 1.13 - .9 * at.x) + .3);${kind === "city" ? `
          // Over the towns it opens.
          $lift *= $lift > 0. ? 5.5 : 2.;` : ""}
          p.y += $lift;`}
          float wide = pixel * t;
          vec3 found = $edge(p, wide);
          if (found.x < 0. && before > 0. && i < 128) {
            // It has gone in: back to the very surface, or each pixel would begin at another depth and draw contour lines.
            t += pace * found.x / (before - found.x);
            before = -1.;
            pace = 0.;
            continue;
          }
          // Only once each time: it may have come back to just outside.
          before = before < 0. && found.x < .006 ? -1. : found.x;
          // Long steps through clear air. Inside they grow with the depth.
          pace = found.x > 0. && before >= 0. ? max(.7 * found.x, .005 + 2. * wide) : max(.002 + .5 * wide, 1.25 * min(pace, .03));
          float thick = ramp(found.x, .0, -max(${SOFT[kind]}, 8. * wide)) * 160.${kind === "city" ? " * ramp(at.y, .0, .18)" : ""};
          ${kind === "heap" ? "" : `// A look that skims over it for so long has found it.
          if (i > 128) thick = 1e3;`}
          if (thick > 0.) {
            float gone = exp(-thick * pace);
            // What adds almost nothing takes the light of the step before.
            if (left * (1. - gone) > .02 * all || light.g == 0.) {
              color = $shine(p, at, found, sun, facing, wide);
              ${kind === "heap" ? "" : `color = mix(color, ${kind === "roof" ? "mix($colors(.7), air, ramp(look.y, -.24, .0))" : "air"}, 1. - $clear(t));`}
            }
            light += left * (1. - gone) * color;
            left *= gone;
            // What is left would not be seen.
            if (left < .03 * all) { light *= all / (all - left); left = 0.; break; }
          }
          t += pace;
        }
        light = (all - left) * (1. - exp(-1.35 * light / max(all - left, 1e-4)));
        ${kind === "heap" ? "light = mix(light, air * (all - left), 1. - exp(-$haze * $haze * away));" : ""}
        return vec4(seen.rgb + light, 1. - left);
      }`;
/** Seen from the ground, with others behind down to the horizon. */
const FROM_GROUND = `
        vec3 look = $lookOf(uv);
        // On tall screens bring the crown into view, keeping both ends of the position control.
        float x = $place.x;
        x *= mix(1., x * x, min(uFrame.y - 1., 1.));
        float back = $LENS / ($size * mix(1., uFrame.y, .3)) + .4;
        vec3 eye = vec3(vec2(.5 - x, -min($place.y, .75)) * uFrame / $LENS * back + vec2(0., .06), -back - .25);
        // This view looks forward and above the horizon. Only the middle column can be parallel to a side wall.
        if (look.x == 0.) look.x = 1e-8;
        vec3 a = (vec3(-1., 0., -1.) - eye) / look, b = (vec3(1., 1., .48) - eye) / look, first = min(a, b), last = max(a, b);
        vec4 seen = $through(vec4(0.), eye, look, sun, max(max(first.x, first.y), max(first.z, 0.)), min(min(last.x, last.y), last.z), .5);
        for (int i = 0; i < 7; i++) {
          vec3 c = random3(hashCell(vec2(i, 1), $seed(5)));
          float size = .9 + .9 * c.y, depth = 2.6 + 1.9 * float(i), z = depth + back, which = float(i % 3 - 1) * .66;
          // From there the eye is as far under the base.
          vec3 from = vec3(which, .06, .75) + vec3((.5 - fract(.618 * float(i) + c.x * .3)) * z * uFrame.x / $LENS * 1.1, eye.y - .06, -z) / size;
          a = (vec3(which - .32, 0., .52) - from) / look, b = (vec3(which + .32, .6, 1.) - from) / look, first = min(a, b), last = max(a, b);
          seen = $through(seen, from, look, sun, max(max(first.x, first.y), max(first.z, 0.)), min(min(last.x, last.y), last.z), 4. * depth);
        }
        return seen;`;
/** Over a layer, or under one that is the same upside down. */
const OVER = (kind) => `
        ${kind === "roof" ? "sun.y = -sun.y; uv.y = 2. * $level() - uv.y;" : ""}
        vec3 look = $lookOf(uv), eye = $eye();
        if (look.y > -.003) return vec4(0.);
        return $through(vec4(0.), eye, look, sun, max((1. - eye.y) / look.y, .05), min(eye.y / -look.y, 40.), 0.);`;
const BANK_TAP = "texture($bank, (low + .5 + vec2(way[i % 3].x, way[i / 3].y)) / size)";
/**
 * Clouds that are a body, and not a drawing: the look goes through them, and at each step asks how much sun gets there.
 *
 * What does not move is worked out once and kept in pictures: the bumps, the shape of the cloud and the light that crosses
 * it, in 128 x 64 x 128 places. Each frame only goes through them, on 540 lines, and the last step makes that larger.
 *
 * A read of a volume is what costs. Counted at 1920 x 1080 with a counter in this same shader, by pixel of the screen: from
 * 13 to 26 on average at the still frame, by variant. The 99th percentile ranges from 46 to 67 and the peak is 132.
 * The pass has 540 lines on any screen, so a small one has more reads for each pixel: from 93 to 163 on average at
 * 390 x 844 with one texel by CSS pixel, and a ninth of that on a phone with three.
 *
 * The ideas, without code of others: bumps from the distance to the nearest of many points, Steven Worley, "A Cellular Texture
 * Basis Function", SIGGRAPH 1996; long steps where the distance says that there is nothing, John C. Hart, "Sphere Tracing",
 * The Visual Computer 12, 1996; light that bounces as the same light crossing less cloud each time, Magnus Wrenninge et al.,
 * "Oz: The Great and Volumetric", SIGGRAPH 2013; the curve that makes the picture larger, Edwin Catmull and Raphael Rom, "A
 * Class of Local Interpolating Splines", 1974; and the soft union of two shapes, Inigo Quilez,
 * https://iquilezles.org/articles/smin/.
 */
export default defineBackground({
    label: "Clouds",
    about: "Large clouds with volume, lit by the sun or by the cities under them, and much clear sky.",
    family: "Sky and Water",
    version: 2,
    loop: 90,
    still: 10,
    controls: {
        kind: main(choice("Kind", { heap: "Cumulus", sea: "From above", roof: "From below", city: "Over a city" }, "heap")),
        place: main(point("Place", 70, 20)),
        size: main(percent("Size", 110, 160, 30)),
        billows: percent("Billows", 55),
        sun: point("Sun", 8, 78),
        behind: percent("Backlight", 25),
        shadow: percent("Shadow", 50),
        haze: percent("Haze", 30),
        colors: palette("Shade, horizon, sky, light", [[0, "#5a86cc"], [0.35, "#cfe3f0"], [0.7, "#3f86d0"], [1, "#fff4e2"]]),
    },
    variants: {
        fair: { label: "Fair Weather", tone: "light", seed: 6, values: {} },
        golden: {
            label: "Golden Edge",
            tone: "light",
            seed: 7,
            values: {
                place: [74, 6], size: 130, sun: [66, 62], behind: 100, shadow: 80, haze: 15,
                colors: [[0, "#223a58"], [0.35, "#e98b3e"], [0.42, "#f2bb70"], [0.48, "#eedfb2"], [0.54, "#abcfd0"], [0.6, "#4d92b8"], [0.7, "#124c7e"], [1, "#ffcd7a"]],
            },
        },
        window: {
            label: "Window Seat",
            tone: "light",
            seed: 4,
            values: {
                kind: "sea", place: [50, 48], size: 90, sun: [96, 62], behind: 55, shadow: 100, haze: 20,
                colors: [[0, "#5f8cc6"], [0.35, "#f3f3f1"], [0.7, "#93bfe8"], [1, "#fff4e0"]],
            },
        },
        storm: {
            label: "Storm Break",
            tone: "dark",
            seed: 3,
            values: {
                kind: "roof", place: [64, 13], size: 150, billows: 35, sun: [78, 12], behind: 65, shadow: 100, haze: 49,
                colors: [[0, "#1b2e42"], [0.35, "#e6dcbe"], [0.7, "#2f485c"], [1, "#ffe3b2"]],
            },
        },
        city: {
            label: "City Below",
            tone: "dark",
            seed: 6,
            values: {
                kind: "city", place: [66, 72], size: 60, sun: [20, 95], behind: 50, shadow: 50, haze: 28,
                colors: [[0, "#0a1524"], [0.35, "#16293f"], [0.7, "#010308"], [1, "#ffb868"]],
            },
        },
    },
    passes: [
        {
            name: "bump",
            size: 512,
            once: true,
            glsl: `
      float $cells(vec3 p, float many, uint seed) {
        p *= many;
        vec3 cell = floor(p), local = p - cell;
        float near = 1.;
        for (int i = 0; i < 27; i++) {
          vec3 side = vec3(i % 3, i / 3 % 3, i / 9) - 1., at = mod(cell + side, many);
          vec3 off = side + random3(hashCell(at.xy + at.z * 37., seed)) - local;
          near = min(near, dot(off, off));
        }
        return 1. - near;
      }
      vec2 $at(vec3 p) {
        return vec2(.58 * $cells(p, 4., 1u) + .28 * $cells(p, 8., 2u) + .14 * $cells(p, 16., 3u), .6 * $cells(p, 3., 4u) + .4 * $cells(p, 6., 5u));
      }
      vec4 $main(vec2 uv) {
        vec2 at = floor(gl_FragCoord.xy), tile = floor(at / 64.);
        if (max(at.x, at.y) > 511.) return vec4(0.);
        vec3 p = vec3((at - tile * 64. - .5) / 62., (tile.x + tile.y * 8.) / 64.);
        return vec4($at(p), $at(p + vec3(0., 0., 1. / 64.))).xzyw;
      }`,
        },
        {
            name: "shape",
            size: 1024,
            once: true,
            reads: { bump: "bump" },
            glsl: ({ kind }) => `${VOLUME}${BUMPS}${TOWER}
      /** How far outside the cloud, and how rough it is there: some parts are smooth and others all bumps. */
      vec2 $at(vec3 p) {
        vec3 q = p${kind === "heap" ? "" : " * .5"} + 3.7 * random3($seed(3));
        float far = 9., rough = .5 + .7 * ramp($bumps(q * ${kind === "heap" ? ".5" : "1."} + .2).y, .45, .8);${kind === "heap" ? HEAP : LAYER}
      }
      vec4 $main(vec2 uv) {${FLOORS}
        return vec4($at(p), $at(after)).xzyw;
      }`,
        },
        {
            name: "lit",
            size: 1024,
            once: true,
            reads: { mass: "shape" },
            glsl: ({ kind }) => `${SHAPE(kind)}${WAYS(kind)}
      /** How much cloud there is that way. */
      float $crossed(vec3 p, vec3 way, float t, float pace) {
        float sum = 0.;
        for (int i = 0; i < 14; i++) {
          vec3 q = p + way * t;
          if (${kind === "heap" ? "(q.z < .5) == (p.z < .5)" : "q.y < 1."}) sum += ramp($volume($mass, $spot(q), $TILE).x, .02, -.06) * pace${kind === "heap" ? "" : " * clamp(q.y / pace + .5, 0., 1.)"};
          t += pace;
          pace *= 1.13;
        }
        return sum;
      }
      ${kind === "city" ? `
      /** How much of the light of the towns gets there. */
      float $open(vec3 p) { return exp(-7. * $crossed(p, vec3(0., -1., 0.), .0, .02)); }` : `
      /** The part of the sky that is seen from there. */
      float $open(vec3 p) {
        float sum = exp(-7. * $crossed(p, vec3(0., 1., 0.), .04, .03));
        for (int i = 0; i < 5; i++) {
          float turn = 1.2566 * float(i);
          sum += exp(-7. * $crossed(p, vec3(.8 * cos(turn), .6, .8 * sin(turn)), .04, .03));
        }
        return sum / 6.;
      }`}
      vec4 $main(vec2 uv) {${FLOORS}
        vec3 way = $sunWay();
        ${kind === "roof" ? "way.y = -way.y;" : ""}
        return vec4($crossed(p, way, .05, .02), $crossed(after, way, .05, .02), $open(p), $open(after));
      }`,
        },
        {
            name: "bank",
            size: 540,
            reads: { mass: "shape", lit: "lit", bump: "bump" },
            glsl: ({ kind }) => `${MARCH(kind)}
      vec4 $main(vec2 uv) {
        vec3 sun = $sunWay();${kind === "heap" ? FROM_GROUND : OVER(kind)}
      }`,
        },
    ],
    reads: { bank: "bank" },
    glsl: ({ kind }) => `${VIEW(kind)}
  /** The bank made larger without blocks nor blur: a cubic curve through its texels, in nine reads. */
  vec4 $sharp(vec2 uv) {
    vec2 size = vec2(textureSize($bank, 0)), at = uv * size - .5, low = floor(at), f = at - low;
    vec2 a = f * (f * (1. - .5 * f) - .5), d = f * f * (.5 * f - .5), c = f * (f * (2. - 1.5 * f) + .5), b = 1. - a - d;
    vec2 w[3] = vec2[3](a, b, d), way[3] = vec2[3](vec2(-1.), c / b, vec2(2.));
    vec4 sum = vec4(0.);
    ${kind === "roof" ? `// The negative weights can draw a black rim under a bright fold. Limit it with the middle tap.
    vec3 middle = vec3(0.);
    for (int i = 0; i < 9; i++) {
      vec4 tap = ${BANK_TAP};
      if (i == 4) middle = tap.rgb;
      sum += tap * w[i % 3].x * w[i / 3].y;
    }
    // At the horizon the color must follow the opacity, including its undershoot.
    if (sum.a > .99) sum.rgb = max(sum.rgb, .85 * middle);` : `for (int i = 0; i < 9; i++) sum += ${BANK_TAP} * w[i % 3].x * w[i / 3].y;`}
    return sum;
  }
  vec4 $background(vec2 uv) {
    vec4 bank = $sharp(uv);
    vec3 look = $lookOf(uv), sun = $sunWay(), light = $air(look, sun);
    ${{
        heap: "",
        sea: "",
        // A dark plain that is lost in the rain.
        roof: "light *= mix(.25, 1., exp(min(look.y, 0.) * 26.));",
        city: `
    light += .7 * stars(centered(uv), .3, $seed(8), 6.2831853 * uPhase, uTexel) * ramp(look.y, .02, .2);
    if (look.y < 0.) {
      // Through the gaps, the streets, far below.
      float down = ($eye().y + .25) / -look.y;
      vec2 ground = $eye().xz + look.xz * down, bent = ground + .3 * sin(ground.yx * 2.7);
      // The lamps gather along the avenues.
      vec2 block = abs(sin(19. * bent + 1.7 * sin(bent.yx * 7.)) * sin(5.3 * bent.yx + 2. * bent));
      vec3 lamps = .3 + 110. * stars(ground * 7., 1., $seed(9), 0., 7. * uTexel * down / $LENS);
      light = mix(light, $colors(0.) * .4 + $colors(1.) * $towns(ground) * (.12 + exp(-9. * min(block.x, block.y)) * lamps), $clear(down));
    }`,
    }[kind]}
    return vec4(max(light * (1. - bank.a) + bank.rgb, 0.), 1.);
  }`,
});
