import { count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * A valley that the eye flies along. The ground is a net of squares, each one split in two triangles, and the
 * look crosses it square by square: over a triangle it comes closer to the ground at an even pace, so where it
 * meets it is exact. Flat in the middle, it rises to both sides in peaks.
 *
 * Lines are averaged over the ground under the pixel, so far away they turn into a tone and not into a
 * pattern. Where the look passes close to an edge, that edge is drawn as much as it covers of the pixel.
 */
const NET = `
  /** The side of a square of the net, with the eye at 1. */
  float $side() { return 5. / $grid; }
  /** How many rows go by in a loop. After them, the valley starts again. Even, as the way in which squares are split. */
  float $rows() { return clamp(2. * round(.225 * uLoop / $side()), 8., 250.); }
  /** Half of the flat middle. Narrow on a phone, or no peak would be seen. */
  float $flat() { return (round(1.4 * min(uFrame.x, 1.5) / 1.5 / $side()) + .5) * $side(); }`;
export default defineBackground({
    label: "Synthwave",
    about: "A valley of glowing lines between sharp peaks, with a low sun at its end, and you glide along it.",
    family: "Light",
    version: 1,
    loop: 40,
    still: 6,
    controls: {
        horizon: main(point("Horizon", 50, 42)),
        grid: count("Grid", 16, 4, 40),
        width: number("Line width", { unit: "%", min: 0.5, max: 8, default: 2.4, step: 0.1 }),
        peaks: main(percent("Peaks", 45)),
        sun: main(percent("Sun", 46, 80)),
        stripes: count("Stripes", 6, 0, 10),
        glow: percent("Glow", 50),
        pointer: percent("Pointer", 0),
        colors: palette("Ground, sky, haze, lines, sun", [
            [0, "#05030c"], [0.25, "#0c0926"], [0.5, "#b92f63"], [0.75, "#ff6cc0"], [1, "#ffc47c"],
        ]),
    },
    variants: {
        outrun: { label: "Outrun", tone: "dark", values: {} },
        "night-grid": {
            label: "Night Grid",
            tone: "dark",
            values: {
                horizon: [50, 56], grid: 14, width: 1.4, peaks: 0, sun: 0, glow: 60,
                colors: [[0, "#03060a"], [0.25, "#04080f"], [0.5, "#124a5c"], [0.75, "#7fe9ff"], [1, "#ffffff"]],
            },
        },
        "daylight-grid": {
            label: "Daylight Grid",
            tone: "light",
            values: {
                horizon: [62, 40], grid: 16, width: 2.2, peaks: 55, sun: 0, glow: 0,
                colors: [[0, "#f2f1ee"], [0.25, "#dfe8f0"], [0.5, "#f8f4ee"], [0.75, "#24466e"], [1, "#ffffff"]],
            },
        },
        "neon-peaks": {
            label: "Neon Peaks",
            tone: "dark",
            values: {
                horizon: [38, 34], grid: 12, width: 1.8, peaks: 90, sun: 0, glow: 70,
                colors: [[0, "#02070c"], [0.25, "#04101f"], [0.5, "#0f5f7a"], [0.75, "#38f0d0"], [1, "#eafff8"]],
            },
        },
        "red-sun": {
            label: "Last Sun",
            tone: "dark",
            values: {
                horizon: [60, 30], grid: 14, width: 1.2, peaks: 62, sun: 78, stripes: 0, glow: 30,
                colors: [[0, "#080203"], [0.25, "#1c0406"], [0.5, "#b3200f"], [0.75, "#ff6a3c"], [1, "#ff7a3a"]],
            },
        },
    },
    passes: [
        {
            // The height of each corner of the net, 0 to 1: columns from the middle and rows ahead. The last row, which
            // no valley reaches, has the five colors: the palette is a loop, and the picture asks for them all over.
            name: "peaks",
            size: 256,
            once: true,
            glsl: `${NET}
      vec2 $rock(vec2 at) {
        vec2 q = at * vec2(.21, .15);
        // Ridges that meet in summits, and a broken edge.
        float fold = 1. - 2.1 * abs(noise2(q, $seed(1), 0.).x + .25 * noise2(q * 2.3, $seed(5), 0.).x);
        return vec2(max(fold, 0.), noise2(q * .6 + 9., $seed(6), 0.).x);
      }
      vec4 $main(vec2 uv) {
        if (gl_FragCoord.y > 255.) return vec4($colors(.25 * floor(gl_FragCoord.x)), 1.);
        vec2 at = floor(gl_FragCoord.xy) - vec2(127.5, 0.), place = at * $side();
        float past = abs(place.x) - $flat(), whole = $rows() * $side();
        if (past <= 0.) return vec4(0.);
        vec2 rock = mix($rock(place), $rock(place - vec2(0., whole)), ramp(at.y / $rows(), .7, 1.));
        float rise = past / (past + 2.6), dice = random1(hashCell(at + .5, $seed(7)));
        return vec4(rise * (.1 + .75 * rock.x * rock.x * (1. + rock.y) + (.12 + .3 * rock.x) * (dice - .3)), 0., 0., 1.);
      }`,
        },
    ],
    reads: { tops: "peaks" },
    glsl: `
  const float $LENS = 1.1;
  ${NET}
  float $corner(vec2 at) { return texelFetch($tops, ivec2(at.x + 128., mod(at.y, $rows())), 0).x * 4. * $peaks; }

  vec3 $soil, $night, $haze, $ink, $gold;
  vec3 $tone(int which) { return texelFetch($tops, ivec2(which, 255), 0).rgb; }

  /** The sky without clouds nor sun, at \`p\` short sides from the end of the valley. */
  vec3 $clear(vec2 p) {
    float up = max(p.y, 0.), near = exp(-1.3 * p.x * p.x);
    return mix($night, $haze, .85 * exp(-up / (.035 + .1 * near)) + .15 * near * exp(-up / .3));
  }

  /** The same with clouds. At the end of the valley and below there are none. */
  vec3 $sky(vec2 p) {
    float up = max(p.y, 0.);
    vec3 light = $clear(p);
    if (up <= 0.) return light;
    // Long banks of thin cloud, lit from below.
    float bank = fbm2(vec2(p.x * 1.1, up * 9.), 4, .5, $seed(8), 6.2831853 * uPhase, uTexel * 9.).x;
    return mix(light, $haze * 1.1, .55 * ramp(bank, .02, .4) * exp(-up / .16) * ramp(up, .0, .06));
  }

  /** The sun over that sky, with cuts through which it is seen. \`soft\` is how out of focus it is. */
  vec3 $sunOn(vec3 light, vec2 p, float soft) {
    float radius = .5 * $sun, high = .62 * radius;
    if (radius <= 0.) return light;
    vec2 off = p - vec2(0., high);
    float past = length(off) - radius, up = off.y / radius;
    vec3 disc = mix($haze * 1.15, $gold * 1.25, ramp(up, -.75, .7));
    light += (disc * .3 * exp(-max(past, 0.) / (.12 * radius + .01)) + $haze * .22 * exp(-max(past, 0.) / (.9 * radius))) * step(0., past) * $glow * 2. * ramp(up, -.95, .1);
    float cover = edge(-past, soft);
    if ($stripes > 0.) {
      // Wide below and finer up to the middle. In a loop, each one takes the place of the next.
      float step = 1.25 / $stripes, at = (up + 1. + step * uPhase) / step, cut = floor(at + .5) * step - step * uPhase - 1.;
      cover *= 1. - line((up - cut) * radius, radius * step * .62 * ramp(cut, .3, -1.), soft);
    }
    return mix(light, disc, cover);
  }

  /** What part of a pixel that covers \`print\` is on lines 1 apart and \`width\` wide. */
  float $lines(float at, float width, float print) { return sunSlats(at + .5 * width, width, max(print, 1e-4)); }

  /** The light around them, for a pixel that covers that much. */
  float $halo(float at, float print) {
    float away = abs(at - floor(at + .5));
    return mix(.17, exp(-away * 9.) + .35 * exp(-away * 40.), detailFade(print));
  }

  /**
   * What is seen at \`at\` lengths of the look: the ground, where it slopes like that, or the sky if it is
   * \`open\`. All in one place, because the floor mirrors the same sky and the same sun.
   */
  vec3 $seen(vec2 p, float at, vec2 slope, float walk, bool open) {
    bool level = !open && slope == vec2(0.);
    vec3 look = vec3(p.x, p.y, $LENS), normal = vec3(-slope.x, 1., -slope.y), place = look * at;
    float meets = min(dot(normal, look), -.004), far = place.z, down = min(-p.y, 1.), soft = uTexel;
    vec2 right = uTexel * at * (vec2(1., 0.) - look.xz * normal.x / meets), ahead = -uTexel * at * look.xz / meets;
    vec2 print = vec2(length(vec2(right.x, ahead.x)), length(vec2(right.y, ahead.y))) / $side();
    vec2 q = place.xz / $side() + vec2(.5, walk), to = p;
    normal = normalize(normal);
    if (level) {
      // The floor is polished, and not quite even: what it mirrors breaks into strokes.
      vec2 wet = vec2(place.x * .9, (place.z + walk * $side()) * 3.);
      // One loop behind, the same floor: it takes over little by little, so that the end meets the start.
      float rough = 0., late = ramp(uPhase, 0., 1.);
      int floors = late > 0. ? 2 : 1;
      for (int i = 0; i < floors; i++) {
        vec2 dent = wet - vec2(0., 3. * $rows() * $side() * float(i));
        rough += (noise2(dent, $seed(2), 0.).x * detailFade(3. * ahead.y) + .6 * noise2(dent * 2.7, $seed(9), 0.).y * detailFade(8. * ahead.y)) * (i == 0 ? 1. - late : late);
      }
      to = vec2(p.x * (1. + .3 * down) + .28 * rough * down, down * (1. + 1.7 * rough));
      soft = .01 + .16 * down;
    }

    vec3 behind = $sky(to), shown = behind;
    if (open && p.y > .1) shown += stars(p, .5, $seed(4), 6.2831853 * uPhase, uTexel) * .5 * ramp(p.y, .1, .6) * ramp(luma($night), .1, .02) * step(.5 * $sun, length(p - vec2(0., .31 * $sun)));
    if (level || open && p.y >= 0.) shown = $sunOn(shown, to, soft);
    if (open) return shown;
    if (level) behind = $clear(p);

    // The end of the valley lights the sides that look at it, and the sky fills in the rest.
    float steep = 1. - normal.y * normal.y, facing = max(dot(normal, vec3(-.66 * sign(place.x), .45, .3)), 0.);
    vec3 light = $soil * mix($night * $night, vec3(1.), min(.12 + 1.1 * facing, 1.));
    light += mix($haze, $gold, .1) * steep * facing * facing * .5 * (1. - luma(light));
    if (level) {
      // It takes the color of the haze, or gold over violet would be green.
      vec3 tint = $haze / max(max(max($haze.r, $haze.g), $haze.b), .002);
      light = mix(light, shown * mix(vec3(1.), tint, .45), .05 + .75 * pow(1. - down, 5.));
    }

    vec2 drawn = vec2($lines(q.x, $width, print.x), $lines(q.y, $width, print.y));
    // Sparks that run along the valley, each line at its own time.
    float own = random1(hashCell(vec2(floor(q.x + .5), 7.), $seed(3))), run = fract(far / 22. + own - 2. * uPhase);
    float spark = $glow * exp(-14. * (1. - run)) * step(.55, fract(own * 7.3)), beside = $halo(q.x, print.x);
    vec3 ink = $ink * (1. - .5 * steep);
    light = mix(light, ink * (1. + .8 * $glow), over(drawn.x, drawn.y) * (1. - .35 * steep));
    light += ink * $glow * (.16 * (beside + $halo(q.y, print.y)) + 4. * spark * max(beside - .2, 0.));

    return mix(behind, light, exp(-far * far / 300. - far / 40.));
  }

  vec4 $background(vec2 uv) {
    vec2 p = (uv - $horizon) * uFrame - $pointer * uPointer.z * (uPointer.xy - .5) * vec2(.16, .1);
    float side = 5. / $grid;
    float walk = $rows() * uPhase + floor(12. / side) * uScroll;

    $soil = $tone(0);
    $night = $tone(1);
    $haze = $tone(2);
    $ink = $tone(3);
    $gold = $tone(4);

    float through = 1., floorAt = p.y < 0. ? -1. / p.y : 1e6, last = min(110. * side, 46.) / $LENS;
    // Over the flat middle nothing is in the way. The peaks begin where the look leaves it.
    float at = ($flat() - .5 * side) / max(abs(p.x), 1e-5);
    vec2 pace = vec2(p.x, $LENS) / side, from = vec2(.5, walk), way = vec2(p.x < 0. ? -1. : 1., 1.);
    // The ground that it meets: how much of the pixel it takes, how far it is and how it slopes.
    float share = 0., spot = floorAt;
    vec2 slope = vec2(0.);
    // How many squares are left to cross.
    int left = 0;
    if (at < min(floorAt, last) && $peaks > 0.) left = int(min(last * (abs(pace.x) + pace.y) + 3., 150.));
    else if (floorAt < last) { share = 1.; through = 0.; }

    vec2 cell = floor(from + pace * (at + 1e-4)), lean = vec2(0.);
    float gap = 1. + p.y * at, before = 1e6;
    // The walk stops at each thing that it meets and then goes on, so that \`$seen\` is written once and out of
    // the steps. With a copy inside of them, Direct3D takes half a minute to compile it.
    vec3 sum = vec3(0.);
    bool more = true, second = false;
    while (more) {
      while (left > 0 && !(share > 0.)) {
        vec4 tall = vec4($corner(cell - vec2(.5, 0.)), $corner(cell + vec2(.5, 0.)), $corner(cell + vec2(-.5, 1.)), $corner(cell + vec2(.5, 1.)));
        vec2 ends = (cell + max(way, 0.) - from) / vec2(abs(pace.x) < 1e-5 ? 1e-5 : pace.x, pace.y);
        float leave = min(ends.x, ends.y);
        // Half of the squares are split one way and half the other.
        bool turned = mod(cell.x + cell.y, 2.) > .5;
        vec2 inside = from - cell, run = pace;
        if (turned) { inside.x = 1. - inside.x; run.x = -run.x; tall = tall.yxwz; }
        float split = (inside.x - inside.y) / (run.y - run.x);
        for (int j = 0; j < 2; j++) {
          // If it stopped between the two triangles, it goes on from there.
          if (j == 0 ? second : share > 0.) continue;
          float next = j == 0 ? clamp(split, at, leave) : leave;
          vec2 middle = inside + run * .5 * (at + next);
          vec2 tilt = middle.x > middle.y ? vec2(tall.y - tall.x, tall.w - tall.y) : vec2(tall.w - tall.z, tall.z - tall.x);
          vec2 end = inside + run * next;
          float now = 1. + p.y * next - tall.x - dot(tilt, end);
          tilt /= side;
          if (turned) tilt.x = -tilt.x;
          float thin = .5 * uTexel * at;
          if (now < -.5 * uTexel * next) {
            share = through;
            through = 0.;
            spot = mix(at, next, clamp(gap / (gap - now), 0., 1.));
            slope = tilt;
            left = 0;
          } else {
            // An edge that the look only brushes.
            if (gap < thin && gap >= -thin && before > gap && now > gap) {
              float cover = .5 - gap / (uTexel * at);
              share = through * cover;
              through *= 1. - cover;
              spot = at;
              slope = lean;
            }
            before = gap;
            gap = now;
            lean = tilt;
            at = next;
            second = j == 0;
          }
        }
        if (!second) {
          left = through < .01 || at > last || (p.y > 0. && 1. + p.y * at > 5. * $peaks) ? 0 : left - 1;
          cell += ends.x < ends.y ? vec2(way.x, 0.) : vec2(0., 1.);
        }
      }
      // With nothing left to cross, what is still missing is sky.
      bool open = !(share > 0.);
      sum += (open ? through : share) * $seen(p, spot, slope, walk, open);
      more = !open && through > 0.;
      share = 0.;
    }
    return vec4(sum, 1.);
  }`,
});
