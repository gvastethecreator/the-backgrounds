import { choice, color, defineEffect, main, number, palette, percent } from "../../engine/contract.js";
import { signsOf } from "../lib/glyph.js";
/** What follows the outline of things in each set. */
const OUTLINE = { classic: "strokes", blocks: "halves", lines: "strokes" };
const cellOf = "vec2($size * 2. / 3., $size)";
/**
 * What a cell of the picture asks for: the `$ground` that is seen between its signs, how much of it they have to cover,
 * its `$tone`, and in which color.
 *
 * With the colors of the picture any sign can keep the light, if its ink is lighter or darker. So the tone goes as the eye
 * sees it, which gives a sign to the dark too. With a palette the ink is what it is, and only the cover can keep it.
 */
const inkOf = (paint) => `
  vec3 $ground(vec3 light) { return mix($paper, light, $backdrop); }
  ${paint === "picture"
    ? `
  vec3 $ink(vec3 light, float cover) { return inkColor(light, $ground(light), cover); }
  float $cover(vec3 light) {
    // A little less than the purest ink needs: a color with one full channel would leave no room for any sign.
    vec3 paper = $ground(light);
    bool darker = luma($paper) > .2;
    float cover = mix(inkCover(light, paper, darker), inkCover(vec3(luma(light)), vec3(luma(paper)), darker), .3);
    return pow(cover, .5 + .5 * cover);
  }`
    : `
  vec3 $ink(vec3 light, float cover) { return $colors(toOklab(min(light, 1.)).x); }
  float $cover(vec3 light) {
    float under = luma($ground(light)), over = luma($ink(light, 1.)) - under;
    return clamp((luma(light) - under) / (abs(over) < 1e-3 ? 1e-3 : over), 0., 1.);
  }`}
  float $tone(vec3 light) {
    float cover = $cover(light), up = pow(cover, $contrast), down = pow(1. - cover, $contrast);
    return up / max(up + down, 1e-4);
  }`;
/** The picture written with signs. */
export default defineEffect({
    label: "ASCII",
    about: "Writes the picture with letters, blocks or strokes, as an old terminal or a typewriter.",
    version: 1,
    place: "style",
    cost: "light",
    controls: {
        size: main(number("Size", { unit: "px", min: 8, max: 48, default: 15, step: 1 })),
        characters: main(choice("Characters", { classic: "Classic", blocks: "Blocks", lines: "Lines" }, "classic")),
        contrast: number("Contrast", { min: 0.5, max: 2, default: 1 }),
        edges: number("Edges", { min: 0, max: 1, default: 0.4 }),
        paint: choice("Color", { picture: "From the picture", palette: "Palette" }, "picture"),
        colors: palette("Palette", [[0, "#1f7a4d"], [1, "#c9ffd2"]]),
        paper: color("Paper", "#07080a"),
        backdrop: percent("Backdrop", 20, 80),
    },
    variants: {
        terminal: { label: "Terminal", values: {} },
        typewriter: {
            label: "Typewriter",
            values: { size: 12, paint: "palette", colors: [[0, "#1d1a1c"], [1, "#4a3f3f"]], paper: "#efe8d8", backdrop: 0 },
        },
        blocks: { label: "Block Mode", values: { size: 18, characters: "blocks", edges: 0.8, backdrop: 10 } },
    },
    passes: [
        {
            name: "cells",
            cell: ({ size }) => [(size * 2) / 3, size],
            reads: { picture: "input" },
            glsl: `vec4 $main(vec2 uv) {
        vec2 cell = ${cellOf}, corner = floor(uv * uSize);
        return meanLight($picture, cellUv(corner, cell, uSize), cellUv(corner + 1., cell, uSize));
      }`,
        },
        {
            // For each cell: its tone and its outline, as the number of a sign and how far it is into the next one, and how much
            // of an outline it is. Near the limit a sign fades into the other, so that nothing blinks when the picture moves.
            name: "signs",
            cell: ({ size }) => [(size * 2) / 3, size],
            reads: { cells: "cells" },
            glsl: ({ characters, paint }) => {
                const { count, glsl } = signsOf(characters, "sign");
                const whole = characters === "blocks";
                return `${glsl}${inkOf(paint)}
        float $at(ivec2 at) {
          vec4 mean = texelFetch($cells, clamp(at, ivec2(0), ivec2(uSize) - 1), 0);
          return $tone(mean.rgb / max(mean.a, 1e-4));
        }
        float $inked(int i) { return i < ${count} ? $signInk(i) : 1. - $signInk(${2 * count - 1} - i); }
        vec4 $main(vec2 uv) {
          ivec2 at = ivec2(uv * uSize), x = ivec2(1, 0), y = ivec2(0, 1);
          float tone = $at(at), sign = 0.;
          for (int i = 1; i < ${2 * count}; i++) {
            float below = $inked(i - 1), above = $inked(i);
            if (tone > below) sign = float(i - 1) + ramp((tone - below) / max(above - below, 1e-4), .45, .55);
          }
          float a = $at(at - x + y), b = $at(at + x + y), c = $at(at - x - y), d = $at(at + x - y);
          vec2 slope = vec2(b + d - a - c + 2. * ($at(at + x) - $at(at - x)), (a + b - c - d + 2. * ($at(at + y) - $at(at - y))) / 1.5);
          float turn = atan(slope.y, slope.x + 1e-6) ${whole ? "/ 6.2831853" : "/ 3.1415927 + .5"};
          turn = fract(turn) * 8.;
          float edge = mix(2.4, .25, sqrt($edges));
          return vec4(sign, floor(turn) + ramp(fract(turn), .4, .6), step(.001, $edges) * ramp(length(slope), edge, 1.25 * edge), tone);
        }`;
            },
        },
    ],
    reads: { cells: "cells", signs: "signs" },
    glsl: ({ characters, paint }) => {
        const { count, glsl } = signsOf(characters, "sign");
        const outline = signsOf(OUTLINE[characters], "outline");
        return `${glsl}${outline.glsl}${inkOf(paint)}
    // Of a sign, what is drawn here and how much it covers in all.
    vec2 $draw(int i, vec2 local, float pixel) {
      bool back = i >= ${count};
      i = back ? ${2 * count - 1} - i : i;
      vec2 drawn = vec2(glyph($sign(i), local, pixel), $signInk(i));
      return back ? 1. - drawn : drawn;
    }
    ${characters === "blocks"
            ? `
    // A block cut in two leans to the cell of each side, as much to one as to the other: its light is the same. On a thin
    // line, brighter than both sides, there is nothing to cut.
    vec3 $side(vec2 at) {
      vec4 mean = texelFetch($cells, clamp(ivec2(at), ivec2(0), textureSize($cells, 0) - 1), 0);
      return mean.rgb / max(mean.a, 1e-4);
    }
    vec3 $follow(int i, vec2 index, vec3 light, vec2 local, float pixel) {
      i %= 8;
      float turn = .78539816 * float(i);
      vec2 way = round(vec2(cos(turn), sin(turn)));
      vec3 rise = $side(index + way) - light, fall = light - $side(index - way);
      vec3 lean = .5 * sign(rise) * min(abs(rise), abs(fall)) * step(0., rise * fall);
      return light + lean * (2. * glyph($outline(i), local, pixel) - 1.);
    }`
            : `
    vec2 $follow(int i, vec2 local, float pixel) {
      i %= 8;
      return vec2(glyph($outline(i), local, pixel), $outlineInk(i));
    }`}
    vec4 $effect(vec4 color, vec2 uv) {
      vec2 cell = ${cellOf}, count = vec2(textureSize($cells, 0));
      vec2 place = cellPlace(uv, cell, count), index = floor(place), local = place - index;
      vec4 mean = texelFetch($cells, ivec2(index), 0), sign = texelFetch($signs, ivec2(index), 0);
      vec3 light = mean.rgb / max(mean.a, 1e-4);
      float pixel = uTexel / ($size * uPx);
      int i = int(sign.x);
      vec2 drawn = mix($draw(i, local, pixel), $draw(min(i + 1, ${2 * count - 1}), local, pixel), sign.x - float(i));
      i = int(sign.y);
      ${characters === "blocks"
            ? `
      vec3 shown = mix($ground(light), $ink(light, drawn.y), drawn.x);
      vec3 cut = mix($follow(i, index, light, local, pixel), $follow(i + 1, index, light, local, pixel), sign.y - float(i));
      ${paint === "palette" ? "cut = mix($paper, $ink(cut, 1.), $cover(cut));" : ""}
      shown = mix(shown, cut, sign.z);`
            : `
      vec2 edge = mix($follow(i, local, pixel), $follow(i + 1, local, pixel), sign.y - float(i));
      drawn = mix(drawn, mix(edge, 1. - edge, ramp(sign.w, .5, .6)), sign.z);
      vec3 shown = mix($ground(light), $ink(light, drawn.y), drawn.x);`}
      return vec4(shown * mean.a, mean.a);
    }`;
    },
});
