import { choice, color, count, defineEffect, main, number, percent } from "../../engine/contract.js";
import { shrinking, SIX } from "../lib/pyramid.js";
/** What each line leaves: `drawn`, its color and how much of it there is, and `ground`, what its body shows below. */
const PAINT = {
    light: `
      float lit = (.02 + 2.2 * pow(max(land.x, 0.), 1.6)) * (.3 + 1.3 * shade * shade) * alive;
      vec3 drawn = hue * lit + vec3(.8) * pow(shade, 6.) * land.x * alive;
      // Between two lines there is land: its color and its light go from one to the other.
      float down = clamp((place - y) / max(place - before, 1e-4), 0., 1.), there = mix(born, last, down);
      vec3 soil = texture($light, vec2(uv.x, there)).rgb;
      vec4 below = texture($land, vec2(uv.x, there));
      float dim = $shade(below, rise);
      vec3 ground = soil * (.02 + .45 * dim * dim * alive) * (1. - .75 * down);
      // White lines are lost on a light picture: there it is a print, with the color of the picture below and the lines cut in.
      vec3 plain = light / max(1., top);
      float cut = clamp(1.2 - 1.2 * shade + .8 * strong, 0., 1.), quiet = 1. - alive * (1. - strong * strong) - strong * strong;
      drawn = mix(drawn, plain * mix(mix(.75, .08, cut), .84, quiet) * mix(vec3(1.), hue, .8), day);
      ground = mix(ground, soil / max(1., max(soil.r, max(soil.g, soil.b))) * min(.6 + .58 * dim, 1.06), day);
      float wide = $thickness * uPx * mix(mix(.7, 1.2, land.x), mix(.5, 1.6, cut) * (1. - .6 * quiet), day) * scale;`,
    pen: `
      // Where the picture has a color, the machine takes the pen of that color.
      float tint = strong * ramp(land.x, .15, .5);
      // The pen presses on the side in shadow. Between two lines there is room for one more, and it is drawn only there: need
      // is above 0 along that stroke, and says how far its nearest end is.
      float dark = clamp(1.15 - 1.2 * shade + .5 * tint + 2.4 * day * max(mean - land.x, 0.), 0., 1.);
      float press = dark, ends = 1.;
      if (between) {
        float need = .5 - shade, ahead = .5 - $shade(texture($land, vec2(uv.x + .004 / uFrame.x, born)), rise);
        float far = need / max(abs(ahead - need) / .004, .05) / ($thickness * uPx);
        ends = $ends(far);
        press *= mix(.35, .75, ramp(need, 0., .15));
      }
      // One load of ink lasts a stroke, longer than the picture is tall. Its last part is dry: thinner, and open where the paper is rough.
      float way = uv.x * uFrame.x / 1.7 + random1(hashCell(vec2(row, 0.), 11u)), along = fract(way) * 1.7;
      float dry = ramp(along, 1.2, 1.65) * dark;
      float tooth = noise2(vec2(uv.x * uFrame.x, y) / uPx * vec2(.09, .7), 5u, 0.).x;
      float drop = $ends(min(along, 1.7 - along) / ($thickness * uPx));
      vec3 drawn = mix($ink, hue * hue * .55, tint * .85);
      drawn = mix($paper, drawn, mix(.72, 1., press) * (1. - .5 * dry * ramp(tooth, -.15, .25)));
      vec3 ground = $paper;
      float wide = $thickness * uPx * mix(.3, 1.9, press) * (between ? 1. : max(alive, tint)) * ends * drop * (1. - .3 * dry);`,
    glow: `
      float lit = (.02 + 2.1 * pow(land.x, 1.6)) * (.25 + 1.3 * shade * shade) * alive;
      // Weak, the beam is deep in color; strong, it burns to white. It has no edge: it is densest in the middle.
      vec3 drawn = pow($ink, vec3(mix(2.4, .5, min(lit, 1.)))) * (.06 + 1.7 * lit);
      // The glass keeps the light for a while: near the beam it is the color of the tube, and further it is deeper.
      float down = max(under, 0.);
      vec3 ground = 1.2 * pow(land.x, 1.8) * alive * ($ink * .3 * exp(-down / (2.5 * uPx)) + $ink * $ink * .12 * exp(-down / .03));
      float wide = $thickness * uPx * mix(.6, 1.15, land.x) * scale, off = 2. * under / wide;
      drawn *= 1. - .65 * min(off * off, 1.);`,
};
/** A small picture read without corners, however much it grows: four reads that weigh as a cubic B-spline of sixteen. */
const ROUND = `
vec4 $round(sampler2D from, vec2 uv) {
  vec2 count = vec2(textureSize(from, 0)), at = uv * count - .5, cell = floor(at), f = at - cell, g = 1. - f;
  vec2 first = g * g * g / 6., last = f * f * f / 6.;
  vec2 second = 2. / 3. - f * f * (1. - .5 * f), third = 1. - first - second - last;
  vec2 low = first + second, high = third + last;
  vec2 a = (cell - .5 + second / low) / count, b = (cell + 1.5 + last / high) / count;
  return (texture(from, a) * low.x + texture(from, vec2(b.x, a.y)) * high.x) * low.y
    + (texture(from, vec2(a.x, b.y)) * low.x + texture(from, b) * high.x) * high.y;
}`;
const SOFTENED = `${ROUND}
vec4 $sized(int i, vec2 uv) {
  return i < 1 ? $round($size0, uv) : i < 2 ? $round($size1, uv) : i < 3 ? $round($size2, uv)
    : i < 4 ? $round($size3, uv) : i < 5 ? $round($size4, uv) : $round($size5, uv);
}
float $level(vec2 uv, float radius) {
  float at = clamp(log2(radius / .003), 0., 5.);
  int i = int(min(at, 4.));
  return mix($sized(i, uv).a, $sized(i + 1, uv).a, at - float(i));
}`;
/** What is high. `around` is the light of the surroundings. */
const HEIGHT = {
    // What stands out from its surroundings rises more: a picture that is all light, or all dark, has relief too.
    light: `float $land(vec2 uv, float radius, float around) {
    float high = $level(uv, radius);
    return 1.1 * (1. - exp(-1.4 * (.75 * high + .7 * (high - around) + .05)));
  }`,
    // What is lighter than the calm tone of the picture rises. Where that tone is already light, what is darker rises too: the
    // subject is always the hill.
    apart: `float $land(vec2 uv, float radius, float around) {
    vec4 tone = texelFetch($mean, ivec2(0), 0);
    float calm = tone.y + tone.z, high = $level(uv, radius), apart = high - calm;
    apart *= apart > 0. ? 1. : ramp(calm, .68, .88);
    apart = sqrt(apart * apart + .0009) - .03;
    return 1.1 * (1. - exp(-mix(1.35, 4., ramp(calm, .3, .8)) * (apart + .35 * max(high - around, 0.))));
  }`,
};
/** The width of a stroke near its end, `far` in widths of the pen: round, and a little fuller, as the ink pools where it stops. */
const ENDS = `float $ends(float far) {
    float cap = clamp(far * 1.6, 0., 1.);
    return sqrt(cap * (2. - cap)) * (1. + .28 * exp(-far * far / 9.));
  }`;
/** For the pen, a large and pale thing also has a side in shadow: the slope of the land seen from far away. */
const BROAD = `vec2 lamp = vec2(-.05, .04) / uFrame;
        apart = .5 * apart + .42 * ($land(uv - lamp, .05, around) - $land(uv + lamp, .05, around));`;
const controls = {
    lines: main(count("Lines", 70, 12, 140)),
    height: main(percent("Height", 18, 40)),
    thickness: number("Thickness", { unit: "px", min: 0.5, max: 8, default: 1.5, step: 0.1 }),
    tilt: number("Tilt", { min: 0, max: 1, default: 0.4 }),
    softness: percent("Softness", 30),
    flat: percent("Flat land", 45),
    paint: choice("Drawn with", { light: "Light of the picture", pen: "Pen on paper", glow: "Glowing beam" }, "light"),
    ink: color("Ink", "#1d2433"),
    paper: color("Paper", "#f3ead8"),
};
/**
 * The picture as a land of lines, where its light is the height.
 *
 * The idea is the image synthesizer of Steve Rutt and Bill Etra (1973), which moved the beam of a tube up with the light of a
 * video. A tube cannot hide a line behind another: here each pixel asks the lines from the nearest to the farthest, and the
 * first one whose body reaches it wins.
 */
export default defineEffect({
    label: "Luma Lines",
    about: "Draws the picture with lines that rise where there is light and hide each other, as a land seen from above.",
    version: 1,
    place: "style",
    cost: "heavy",
    controls,
    variants: {
        scan: { label: "Scan Relief", values: {} },
        plot: { label: "Paper Plot", values: { paint: "pen", lines: 80, height: 17, thickness: 1.6, tilt: 0.2, flat: 25 } },
        beam: {
            label: "Mono Beam",
            values: { paint: "glow", lines: 28, height: 29, thickness: 5, tilt: 0.55, softness: 32, flat: 15, ink: "#ffc88a" },
        },
    },
    passes: [
        ...shrinking({
            levels: 6,
            // In the alpha goes the height: the light as the eye sees it, which never passes 1.
            first: `vec4 $main(vec2 uv) {
        vec4 light = meanLight($picture, uv - .5 / uSize, uv + .5 / uSize);
        return vec4(light.rgb, 1.1 * (1. - exp(-2. * pow(max(luma(light.rgb), 0.), .45))));
      }`,
        }),
        {
            // The mean height of the picture and the one of its calm part: the mean again, but each time what is far from it counts less.
            name: "mean",
            size: 1,
            reads: { small: "down5" },
            glsl: `vec4 $main(vec2 uv) {
        float mean = 0., calm = 0.;
        for (int turn = 0; turn < 3; turn++) {
          vec2 sum = vec2(0.);
          for (int i = 0; i < 64; i++) {
            float high = texture($small, (vec2(i % 8, i / 8) + .5) / 8.).a, far = turn > 0 ? (high - calm) / .35 : 0.;
            sum += vec2(high, 1.) * exp(-far * far);
          }
          calm = sum.x / sum.y;
          if (turn < 1) mean = calm;
        }
        // In two parts: a texture rounds, and one step of the calm tone would move every line of the picture at once.
        float whole = floor(calm * 256.) / 256.;
        return vec4(mean, whole, calm - whole, 0.);
      }`,
        },
        {
            // The height, its slope to the right and to the back, and how much it stands out from its surroundings.
            name: "land",
            size: 540,
            reads: { ...SIX, mean: "mean" },
            glsl: ({ paint }) => `${SOFTENED}
      ${HEIGHT[paint === "glow" ? "apart" : "light"]}
      vec4 $main(vec2 uv) {
        // A crest narrower than the space between two lines would come and go from one to the next.
        float radius = max(mix(.005, .06, $softness), .7 * uFrame.y / $lines), around = $sized(5, uv).a, h = $land(uv, radius, around);
        vec2 e = .006 / uFrame;
        vec2 slope = vec2(
          $land(uv + vec2(e.x, 0.), radius, around) - $land(uv - vec2(e.x, 0.), radius, around),
          $land(uv + vec2(0., e.y), radius, around) - $land(uv - vec2(0., e.y), radius, around)) / .012;
        float apart = h - $land(uv, 4. * radius, around);
        ${paint === "pen" ? BROAD : ""}
        return vec4(h, slope, apart);
      }`,
        },
    ],
    reads: { mean: "mean", land: "land", light: "down0" },
    glsl: ({ paint }) => `
  // The lamp is up, behind and to the left. What stands out catches it, and what is sunk loses it.
  float $shade(vec4 land, float rise) {
    return clamp(dot(normalize(vec3(-1.6 * rise * land.yz, 1.)), vec3(-.5, .35, .79)) + 1.6 * land.w, 0., 1.);
  }
  ${paint === "pen" ? ENDS : ""}
  vec4 $effect(vec4 color, vec2 uv) {
    // The picture lies on a floor that leans back: the lines come closer to each other with the distance, and rise less.
    // A tall one is seen more from above, or on a phone the far lines would crowd.
    float lean = 1.6 * $tilt / uFrame.y, y = uv.y * uFrame.y, middle = .4;
    float start = uv.y - ((1. - middle) * $height * sqrt(1. + lean) + 6. * $thickness * uPx) / uFrame.y;
    float lines = $lines${paint === "pen" ? " * 2." : ""};
    float row = ceil(lines * start / (1. + lean - lean * start) - .5);
    vec3 seen = vec3(0.);
    float before = -9., last = 0., open = 1., mean = texelFetch($mean, ivec2(0), 0).x, day = ramp(mean, .55, .75);
    for (int i = 0; i < 400 && open > .004; i++, row++) {
      float t = (row + .5) / lines, near = (1. + lean) / (1. + lean * t), born = near * t, scale = near / sqrt(1. + lean);
      ${paint === "pen" ? `
      bool between = mod(row, 2.) > .5;
      born += .2 / $lines * noise2(vec2(uv.x * uFrame.x * 1.4, row * 5.3), 3u, 0.).x;` : ""}
      vec4 land = texture($land, vec2(uv.x, born));
      float rise = $height * scale, steep = rise * land.y;
      // How far below the line, measured across it.
      float place = born * uFrame.y + rise * (land.x - middle), under = (place - y) / sqrt(1. + steep * steep);
      if (under < -8. * $thickness * uPx) { before = place; last = born; continue; }
      vec3 light = texture($light, vec2(uv.x, born)).rgb;
      float shade = $shade(land, rise);
      // A flat place is drawn softly, and leaves room for a text.
      float alive = mix($flat, 1., ramp(length(land.yz) * .3 + abs(land.w) * 3., .05, .6));
      float top = max(light.r, max(light.g, light.b)), strong = 1. - min(light.r, min(light.g, light.b)) / max(top, 1e-3);
      vec3 hue = light / max(top, .02);
      ${PAINT[paint]}
      // Many thick lines leave a gap between them, or they would be a flat color.
      wide = min(wide, .6 * uFrame.y * near * near / (1. + lean) / $lines);
      // What is above the lower side of the line less what is above the upper one is the part of the pixel it covers, however thin.
      float all = edge(under + .5 * wide, uTexel), body = edge(under - .5 * wide, uTexel), stroke = all - body;
      seen += open * (stroke * drawn + (all - stroke) * ground);
      ${paint === "glow" ? "if (all < 1.) seen += open * (1. - all) * $ink * lit * .3 * exp(under / max(.55 * wide, .5 * uPx));" : ""}
      open *= 1. - all;
      before = place;
      last = born;
    }
    ${paint === "pen" ? "seen = fineGrain(seen + open * $paper, centered(uv), .5, 9u);" : ""}
    return vec4(seen * color.a, color.a);
  }`,
});
