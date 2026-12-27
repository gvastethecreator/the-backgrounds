import { color, defineEffect, main, number, percent } from "../../engine/contract.js";
/** Texels on the short side of the table of strokes: four corners, one for each brush and one to spare. */
const TABLE = 540;
/** Light as the eye takes it, in even steps, and back. Its luma is the tone, and what is left is the color. */
const EYE = `
  vec3 $eye(vec4 light) { return pow(max(light.rgb / max(light.a, 1e-4), 0.) + .01, vec3(1. / 3.)); }
  vec3 $back(vec3 seen) { return pow(max(seen, 0.), vec3(3.)) - .01; }
  float $tint(vec3 seen) { return length(seen - luma(seen)); }`;
/**
 * Paint with large brushes first and add detail with smaller ones. The idea comes from Aaron Hertzmann,
 * "Painterly Rendering with Curved Brush Strokes of Multiple Sizes", SIGGRAPH 1998.
 */
const BRUSHES = [5, 2.4, 1];
/**
 * What the table and the brushes share. A brush has cells, each with one stroke wider and longer than it:
 * here is where that stroke is born, and how much of it there is.
 */
const HAND = `${EYE}
  const int $MORE = 4;
  float $side(int brush) { return max($size * vec3(${BRUSHES.join(", ")})[brush] / .85, ${(2.1 / TABLE).toFixed(5)}); }
  // With a rate, one stroke of each six is painted again each time. The others wait for their turn.
  uint $turn(uint bits) {
    float times = max(round($rate * uLoop), 1.);
    return hash(uvec2(bits, $rate > 0. ? uint(mod(floor(uPhase * times + 1e-3) + float(bits % 6u), times)) / 6u : 0u));
  }
  vec2 $birth(vec2 cell, uint bits) {
    return cell + .5 + .85 * (random2(bits) - .5) + ($rate > 0. ? .25 : 0.) * (random2($turn(bits)) - .5);
  }
  // A stroke has a start and an end, and the shapes do not say which. Each one turns around at an angle of its own.
  float $around(uint bits) { return 1.5708 + 1.2 * (random2(hash(uvec2(bits, 5))).x - .5); }
  // The hairs of a brush, between -1 and 1: smooth from one to the next.
  vec2 $hairs(vec2 p, uint seed) {
    vec2 cell = floor(p), at = smoothstep(0., 1., p - cell), next = vec2(1., 0.);
    return 1.3 * mix(
      mix(random2(hashCell(cell, seed)), random2(hashCell(cell + next, seed)), at.x),
      mix(random2(hashCell(cell + next.yx, seed)), random2(hashCell(cell + 1., seed)), at.x), at.y) - .65;
  }
  // How much there is of a stroke, all of it or nothing, and if it puts a light.
  vec2 $there(int brush, vec2 at, uint bits) {
    vec4 way = texture($flow, at);
    float chance = random2(hash(uvec2(bits, 7))).x, light = ramp(way.w, .06, .11);
    vec3 whole = $eye(texture($whole, at)), other = $eye(texture($small, at)) - whole;
    // Less ground is left in a dark picture, and hardly any where something happens or in what stands out.
    float bare = $bare * mix(.1, 1., ramp(luma(whole), .3, .6)) * mix(1., .1, max(max(ramp(way.z, .03, .15), ramp(way.w, .02, .05)), ramp($tint(other), .16, .28)));
    if (brush == 0) return vec2(ramp(chance, bare - .02, bare + .02), 0.);
    float detail = ramp(way.z * (.6 + .8 * chance) * (.4 + 1.2 * $sharpness) * (brush == 1 ? 2.8 : 1.), .34, .55);
    return brush == 1 ? vec2(detail, 0.) : vec2(max(detail, light), light);
  }`;
/** One stroke in each texel: its color and its angle. */
const STROKES = `${HAND}
  vec4 $main(vec2 uv) {
    ivec2 texel = ivec2(gl_FragCoord.xy), corner = ivec2(uSize) / 2, which = texel / corner;
    int brush = which.x + 2 * which.y;
    if (brush > 2) return vec4(0.);
    vec2 cell = vec2(texel - which * corner - $MORE);
    float side = $side(brush);
    uint bits = hashCell(cell, $seed(0) + uint(brush));
    vec2 at = $birth(cell, bits) * side / uFrame;
    vec2 there = $there(brush, at, bits);
    if (there.x <= 0.) return vec4(0.);
    vec4 way = texture($flow, at);
    float angle = .5 * atan(way.y, way.x + 1e-6);
    // Near an edge the brush was loaded well inside its own side.
    vec2 off = vec2(-sin(angle), cos(angle)) * min(.35 * side, .02) / uFrame;
    vec4 here = texture($small, at), left = texture($small, at + off), right = texture($small, at - off);
    float toLeft = distance($eye(here), $eye(left)), toRight = distance($eye(here), $eye(right));
    vec3 mine = $eye(mix(here, mix(left, right, ramp(toLeft - toRight, -.04, .04)), ramp(distance($eye(left), $eye(right)), .08, .2)));
    vec3 vary = random3(hash(uvec2(bits, 3))) - .5;
    float tone = luma(mine);
    vec3 tint = mine - tone;
    // Mixed on the panel in the shadows and the middle, clean in the lights and where nothing happens.
    float busy = mix(.4, 1., ramp(min(toLeft, toRight) + .3 * way.z, 0., .08)), pale = ramp(tone, .75, .95);
    float broken = $variety * busy * mix(1., .3, there.y) * mix(1., .2, pale);
    tint += broken * (.5 * vary.x * tint + .26 * vary.y * (tint.gbr - tint.brg));
    // Few mixed colors: the strokes of one tone join in a plane.
    float step = tone * 10.;
    tone = mix(tone, (floor(step) + ramp(fract(step), .2, .8)) / 10., $flat * busy * (1. - there.y) * mix(1., .15, pale));
    tone += broken * vary.x * (.05 + .14 * tone);
    angle += (.9 - .7 * $follow) * vary.z;
    return vec4($back(tone + tint), angle - 3.1415927 * ceil((angle - $around(bits)) / 3.1415927));
  }`;
/**
 * What a brush leaves over the one before. The three of them are one program, which compiles once: it knows
 * which brush it is by the size of the image in `which`, half as large each time.
 */
const brush = (i) => ({
    name: `paint${i}`,
    reads: { strokes: "strokes", picture: "input", small: "small", flow: "flow", whole: "whole", which: ["slope", "slope1", "slope2"][i], under: i ? `paint${i - 1}` : "small" },
    glsl: `${HAND}
  vec4 $main(vec2 uv) {
    ivec2 texels = textureSize($which, 0);
    int brush = int(log2(140. / float(min(texels.x, texels.y))));
    float side = $side(brush), pixel = uTexel / side;
    vec2 p = uv * uFrame / side;
    vec4 way = spread($flow, uv), under = texture($under, uv), light = texture($picture, uv), soft = texture($small, uv);
    // The silhouettes of the picture, without its grain.
    light = mix(soft, light, ramp(distance($eye(soft), $eye(light)), .06, .16));
    vec3 mine = $eye(light), clean = light.rgb / max(light.a, 1e-4);
    // On white the strokes melt into each other, and a shadow over it stays one soft mass.
    float tone = luma(mine), melt = .8 * ramp(tone, .5, .75) * (1. - ramp($tint(mine), .04, .12)), blur = max(length(fwidth(mine)), .05);
    if (brush == 0) {
      // The panel, with a thin wash over it. In a dark picture it is dark too, and quiet.
      // Its color is as strong as the light on it.
      vec3 base = $eye(vec4($ground, 1.));
      float day = ramp(luma($eye(texture($whole, uv))), .3, .6), other = luma(base), grain = $hairs(mat2(9., 60., -4., 210.) * uv * uFrame, 8u).x;
      vec3 wash = mix(tone, other, .3 * day) * (1. + .04 * grain) + mix(mine - tone, (base - other) * tone / other, mix(.08, .45, day));
      under = vec4($back(mix(mine, wash, ramp($bare, 0., .15) * (1. - ramp(way.w, .02, .05)))), .5);
    }
    float here = .5 * atan(way.y, way.x + 1e-6), broad = .5 * mix(.95, .5, ramp($stretch, 1.2, 3.));
    // The hairs that are thinner than a pixel are not drawn, the same ones on every screen.
    float thin = max(uTexel, .0011) / side / broad;
    int far = int(ceil($stretch + .4)), row = 2 * far + 1;
    // The two on top: the holes of the first one show the second.
    vec4 first = vec4(0.), second = first;
    vec2 cover = vec2(0.), order = vec2(-1.);
    for (int j = 0; j < row * row; j++) {
      vec2 cell = floor(p) + vec2(j % row, j / row) - float(far);
      uint bits = hashCell(cell, $seed(0) + uint(brush));
      vec2 born = $birth(cell, bits), from = p - born;
      if (length(from) > $stretch + .1) continue;
      ivec2 corner = textureSize($strokes, 0) / 2;
      vec4 stroke = texelFetch($strokes, ivec2(cell) + $MORE + corner * ivec2(brush % 2, brush / 2), 0);
      if (stroke.a == 0.) continue;
      // The chord of an arc has the mean direction of its two ends, so with this one the stroke bends with the shapes.
      float turn = here - stroke.a;
      turn -= 3.1415927 * round(turn / 3.1415927);
      float angle = stroke.a + .5 * clamp(turn, -1.1, 1.1);
      vec2 along = vec2(cos(angle), sin(angle));
      vec2 there = $there(brush, born * side / uFrame, bits);
      float reach = mix($stretch, min($stretch, .75), there.y);
      vec3 vary = random3(hash(uvec2(bits, 11)));
      float at = dot(from, along) / (reach * (.55 + .45 * vary.y)), run = .5 + .5 * at;
      float across = dot(from, vec2(-along.y, along.x)) / (broad * (.6 + .4 * vary.z)) + .16 * sin(at * 2.3 + 6.3 * vary.x);
      // It is lifted while it turns around, or it would jump.
      there.x *= ramp(abs(sin($around(bits) - stroke.a)), .01, .12);
      if (abs(at) > 1. || abs(across) > 1.2 || there.x <= 0.) continue;
      // The hairs: locks of them, and each one.
      uint again = $turn(bits);
      vec2 lock = $hairs(vec2(across * 4., at * reach + 9. * vary.x), again);
      float hair = $hairs(vec2(across * 13. + lock.y, at * reach * .7), again + 1u).x * (1. - ramp(13. * thin, .4, 1.));
      // Loaded at the start. It runs dry hair by hair, and does not follow where the shapes go another way.
      float load = 1.15 - $dry * run * run * 1.2 + .8 * lock.x + .5 * hair - 3. * ramp(abs(turn) * (.4 + .2 * reach), .45, .95);
      // A flat brush never lands square: one corner first, and some hairs before the others. The lift is ragged.
      float rim = min(1. - abs(across) + .2 * lock.y, min(run * 2.4, 1.6 - run * 1.6) * reach / broad + ((vary.y - vary.x) - .5 * across) * across + .9 * lock.x + .5 * hair - .5);
      // It runs out of paint where it enters another color.
      vec3 other = $eye(vec4(stroke.rgb, 1.)) - mine;
      float over = length(other) + 1.5 * $tint(other) - mix(.36, .12, $sharpness) - .12 * lock.x - .1 * hair;
      float shown = edge(min(rim * broad, (load - .35) * .3) - .3 * (1. - there.x), max(pixel, .03)) * edge(-over, blur);
      // Paint gathers where it lands, and the hairs plough it. White has a thin shadow.
      float height = .5 + (.4 * ramp(run, .3, .05) + .5 * lock.x + .6 * hair) * (1. - .7 * melt) * ramp(rim, 0., .25);
      vec4 laid = vec4(mix(stroke.rgb, clean, melt), height);
      // The lights go last.
      float turned = vary.y + step(.5, there.y);
      if (shown > 0. && turned > order.x) {
        second = first; first = laid;
        cover = vec2(shown, cover.x); order = vec2(turned, order.x);
      } else if (shown > 0. && turned > order.y) {
        second = laid; cover.y = shown; order.y = turned;
      }
    }
    return mix(mix(under, second, cover.y), first, cover.x);
  }`,
});
/** The picture painted by hand, with strokes that follow its shapes. */
export default defineEffect({
    label: "Painterly",
    about: "Paints the picture by hand, with brush strokes that follow its shapes, as gouache or oil.",
    version: 1,
    place: "style",
    cost: "heavy",
    controls: {
        size: main(number("Brush size", { unit: "%", min: 0.6, max: 5, default: 1.5, step: 0.1 })),
        follow: main(number("Follow shapes", { min: 0, max: 1, default: 0.7 })),
        stretch: number("Stroke length", { min: 0.6, max: 3.2, default: 1.1 }),
        sharpness: number("Sharpness", { min: 0, max: 1, default: 0.5 }),
        variety: number("Color variety", { min: 0, max: 1, default: 0.18 }),
        dry: number("Dry brush", { min: 0, max: 1, default: 0.5 }),
        relief: number("Relief", { min: 0, max: 1, default: 0.08 }),
        flat: number("Few colors", { min: 0, max: 1, default: 1 }),
        ground: color("Ground", "#96684c"),
        bare: percent("Bare ground", 0, 70),
        rate: number("Paint rate", { unit: "per second", min: 0, max: 12, default: 0, step: 1, animatable: false }),
    },
    variants: {
        gouache: { label: "Gouache", values: {} },
        long: { label: "Long Strokes", values: { size: 1.7, stretch: 3.2, follow: 1, sharpness: 0.35, variety: 0.9, flat: 0, dry: 0.3, relief: 0.7 } },
        sketch: { label: "Oil Sketch", values: { size: 2.4, stretch: 1.7, follow: 0.4, variety: 0.4, flat: 0.3, dry: 0.9, relief: 0.35, bare: 26, rate: 6 } },
    },
    passes: [
        {
            name: "small",
            size: 270,
            reads: { picture: "input" },
            glsl: "vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }",
        },
        { name: "whole", size: 1, reads: { small: "small" }, glsl: "vec4 $main(vec2 uv) { return meanLight($small, vec2(0.), vec2(1.)); }" },
        {
            // The structure tensor as a vector of twice the angle, how strong it is, and what stands out.
            name: "slope",
            size: 135,
            reads: { small: "small" },
            glsl: `${EYE}
      vec3 $at(vec2 uv) { return $eye(texture($small, uv)); }
      // A small place, brighter or of another color than what is on both sides of it, whatever the side.
      float $stands(vec2 uv) {
        float least = 1.;
        for (float i = 0.; i < 4.; i++) {
          vec2 to = .075 * vec2(cos(i * .7854), sin(i * .7854)) / uFrame;
          vec3 one = $at(uv) - $at(uv - to), other = $at(uv) - $at(uv + to);
          least = min(least, min(luma(one) + .2 * $tint(one), luma(other) + .2 * $tint(other)));
        }
        return max(least, 0.);
      }
      vec4 $main(vec2 uv) {
        vec2 x = vec2(1. / uSize.x, 0.), y = vec2(0., 1. / uSize.y);
        vec2 slope = 4. * vec2(luma($at(uv + x) - $at(uv - x)), luma($at(uv + y) - $at(uv - y)));
        // Along the shapes, not across.
        return vec4(slope.y * slope.y - slope.x * slope.x, -2. * slope.x * slope.y, dot(slope, slope), $stands(uv));
      }`,
        },
        { name: "slope1", size: 68, reads: { from: "slope" }, glsl: "vec4 $main(vec2 uv) { return spread($from, uv); }" },
        { name: "slope2", size: 34, reads: { from: "slope1" }, glsl: "vec4 $main(vec2 uv) { return spread($from, uv); }" },
        {
            name: "flow",
            size: 135,
            reads: { near: "slope1", wide: "slope2", slope: "slope" },
            glsl: `vec4 $main(vec2 uv) {
        vec4 near = spread($near, uv), wide = spread($wide, uv);
        // Where the picture says nothing, a calm sweep of its own.
        float calm = .8 + .3 * $stretch * sin(dot(centered(uv), vec2(3., 2.)));
        vec2 way = near.xy + wide.xy + .004 * vec2(cos(calm), sin(calm));
        return vec4(normalize(way), sqrt(max(near.z, 0.)), texture($slope, uv).w);
      }`,
        },
        { name: "strokes", size: TABLE, reads: { small: "small", flow: "flow", whole: "whole" }, glsl: STROKES },
        ...BRUSHES.map((_, i) => brush(i)),
    ],
    reads: { painted: `paint${BRUSHES.length - 1}` },
    glsl: `vec4 $effect(vec4 color, vec2 uv) {
    vec4 paint = texture($painted, uv);
    // A light from the upper left, over the thickness of the paint. In the darks only the shine of the oil is seen.
    vec2 to = vec2(-.0009, .0012) / uFrame;
    float lit = clamp(texture($painted, uv - to).a - texture($painted, uv + to).a, -.8, .8);
    return vec4((paint.rgb * exp(.7 * $relief * lit) + .02 * $relief * max(lit, 0.)) * color.a, color.a);
  }`,
});
