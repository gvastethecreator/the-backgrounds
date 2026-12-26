import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/** What the light falls on, at `at`, in waves. Changes `bare`, how much light it sends back, 1 for a flat wall. */
const FLOORS = {
    wall: `
    bare = 1. + .05 * fbm2(at * 1.7, 4, .6, $seed(5), 0., foot * 1.7).x;`,
    sand: `
    // Ripples that the water has left, steep on one side.
    vec2 bent = at + .5 * noise2(at * .55, $seed(5), 0.) + .12 * noise2(at * 2.7, $seed(6), 0.);
    float ridge = bent.x * .5 + bent.y * 2.1 + 1.3 * noise2(at * .3, $seed(7), 0.).x, part = ridge - floor(ridge);
    float slope = part < .7 ? .5 - part / .7 : (part - .7) / .3 - .5;
    bare = 1. + detailFade(foot * 2.5) * .55 * slope * (.6 + noise2(at * .8, $seed(8), 0.).x) + .13 * fbm2(at * 9., 5, .8, $seed(9), 0., foot * 9.).x;`,
    tiles: `
    // Seen through water that moves, the joints are never quite straight.
    at += .022 * waves(at, 5, vec2(2.4, .8), .5, 3.1, 14., $seed(2), vec2(0.), vec2(0.)).yz;
    vec2 cell = floor(at * 2.7), near = at * 2.7 - cell;
    near = min(near, 1. - near);
    vec3 dice = random3(hashCell(cell, $seed(5)));
    float joint = min(near.x, near.y), fine = foot * 2.7;
    bare = (.92 + .13 * dice.x) * (1. + .14 * exp(-(joint - .035) / .02) * edge(joint - .035, fine));
    bare = mix(bare, .5, line(joint, .06, fine));`,
};
/** Where the floor is under the pixel and how much of it the pixel covers, in waves; and how far from the light it is. */
const place = (floor) => `
  vec4 $floorAt(vec2 uv) {
    // It goes with the height of the picture, so that the horizon stays out of it also on a phone.
    float lens = 1.5 * uFrame.y, unit = lens * cos($angle) * cos($angle) / $size;
    vec4 at = ground(centered(uv), $angle, lens) * unit;
    at.y -= tan($angle) * unit;${floor === "wall" ? `
    // What water throws on a wall comes at a slant, and is drawn out.
    at.xy = mat2(.62, -.5, .8, 1.) * at.xy;` : ""}
    return at;
  }
  float $away(vec2 uv) { return length((uv - $light) * mix(uFrame, vec2(1.2), .5)); }
`;
/**
 * Sunlight that has crossed the waves and gathers on what is under them. The surface is shared out in small
 * beams. Each one goes aside with the slope of its wave and narrows with its curve, and lands as a soft
 * spot. Where many pile up there is a thread of light, that folds and crosses others as the real ones
 * do. No light is made or lost: what shines in a thread is missing around it.
 *
 * The waves are in a picture of their own, so that each beam costs two reads.
 */
export default defineBackground({
    label: "Caustics",
    about: "Threads of sunlight that dance on the bottom of a pool, on sand or on a wall.",
    family: "Sky and Water",
    version: 1,
    loop: 60,
    still: 9,
    controls: {
        size: main(percent("Size", 25, 80, 10)),
        focus: main(percent("Focus", 75)),
        depth: main(percent("Depth", 62)),
        split: percent("Color split", 25),
        floor: choice("Falls on", { wall: "A wall", sand: "Sand", tiles: "Tiles" }, "tiles"),
        angle: number("Angle", { unit: "°", min: 0, max: 70, default: 48, step: 1 }),
        light: point("Light", 68, 60),
        falloff: percent("Falloff", 55),
        colors: palette("Shade to light", [[0, "#5db4c4"], [0.3, "#86d0d9"], [0.6, "#c2eef0"], [1, "#ffffff"]]),
    },
    variants: {
        pool: { label: "Pool", tone: "light", seed: 1, values: {} },
        "wall-light": {
            label: "Wall Light",
            tone: "light",
            seed: 8,
            values: {
                floor: "wall", angle: 0, size: 40, focus: 74, depth: 60, split: 12, light: [80, 78], falloff: 85,
                colors: [[0, "#d6cabb"], [0.35, "#e3d8c7"], [0.65, "#faf0db"], [1, "#fffbf2"]],
            },
        },
        "shallow-sand": {
            label: "Shallow Sand",
            tone: "light",
            seed: 8,
            values: {
                floor: "sand", angle: 25, size: 27, focus: 85, depth: 55, split: 20, light: [74, 45], falloff: 60,
                colors: [[0, "#b39a72"], [0.3, "#cfb78d"], [0.6, "#efdcb4"], [1, "#fffbea"]],
            },
        },
        "deep-water": {
            label: "Deep Water",
            tone: "dark",
            seed: 5,
            values: {
                floor: "sand", angle: 30, size: 25, focus: 78, depth: 64, split: 45, light: [80, 100], falloff: 100,
                colors: [[0, "#01060d"], [0.3, "#06304a"], [0.6, "#2f8fa8"], [1, "#d8fbff"]],
            },
        },
        amber: {
            label: "Amber Glass",
            tone: "dark",
            seed: 7,
            values: {
                floor: "wall", angle: 30, size: 40, focus: 96, depth: 80, split: 60, light: [80, 55], falloff: 85,
                colors: [[0, "#120805"], [0.3, "#6b2a0c"], [0.6, "#e08a2c"], [1, "#fff0cf"]],
            },
        },
    },
    passes: [...["slope", "bend"].map((name) => ({
            // A square of waves that repeats, with a beam in each texel. What is outside of it is not used.
            name,
            size: 256,
            glsl: `vec4 $main(vec2 uv) {
      vec2 p = uv * uSize;
      if (p.x > 256.) return vec4(0.);
      p /= 256.;
      vec4 sum = vec4(0.);
      // The waves come in groups, with calm water between them. The slope of the groups themselves is left out.
      float calm = 0.;
      for (int i = 0; i < 16; i++) {
        bool group = i < 4;
        vec3 wave = waveOf(i, 16, group ? vec2(.12, .02) : vec2(.11, .016), .5, 3.1, .9, $seed(1));
        vec2 k = 6.2831853 * round(wave.xy / 6.2831853);
        float at = dot(k, p) + wave.z, far = length(k);
        if (group) calm += sin(at);
        else {
          float tall = .62 * pow(170. / far, .5) * (.5 + .34 * max(calm + .5, 0.)) / far;
          sum += tall * ${name === "slope" ? "vec4(cos(at) * k, 0., 0.)" : "vec4(-sin(at) * vec3(k.x * k.x, k.x * k.y, k.y * k.y), 0.)"};
        }
      }
      return ${name === "slope" ? "sum" : "sum / 256."};
    }`,
        })), {
            name: "net",
            size: 576,
            reads: { slope: "slope", bend: "bend" },
            glsl: ({ floor }) => `${place(floor)}vec4 $main(vec2 uv) {
      vec4 place = $floorAt(uv);
      vec2 beams = place.xy * 8.5, base = floor(beams);
      float away = $away(uv);
      // How far the light goes aside where the slope is 1, in beams, for red, green and blue.
      vec3 reach = 8.5 * mix(.03, .21, clamp($depth + .4 * uScroll, 0., 1.)) * (1. + .12 * $split * vec3(-1, 0, 1));
      float blur = 8.5 * (.008 + .2 * pow(1. - $focus, 2.) + .1 * $falloff * away * away), soft = blur * blur + .16 * dot(place.zw, place.zw) * 72.;
      vec3 sum = vec3(1e-9);
      for (int y = -4; y < 5; y++) for (int x = -4; x < 5; x++) {
        vec2 cell = base + vec2(x, y), off = beams - cell - .5;
        // They come into the window and leave it without a jump.
        float there = ramp(length(off), 4.5, 3.4);
        if (there <= 0.) continue;
        ivec2 texel = ivec2(cell) & 255;
        vec2 slope = texelFetch($slope, texel, 0).xy;
        vec3 bend = texelFetch($bend, texel, 0).xyz;
        vec3 ax = off.x + reach * slope.x, ay = off.y + reach * slope.y;
        // How the beam has stretched on its way down.
        vec3 jx = 1. - reach * bend.x, jy = -reach * bend.y, jz = 1. - reach * bend.z;
        vec3 sx = (jx * jx + jy * jy) * .3 + soft, sy = (jx + jz) * jy * .3, sz = (jz * jz + jy * jy) * .3 + soft;
        vec3 area = max(sx * sz - sy * sy, 1e-6);
        sum += there * exp(-.5 * (sz * ax * ax - 2. * sy * ax * ay + sx * ay * ay) / area) / sqrt(area);
      }
      return vec4(sum / 6.2831853, 1.);
    }`,
        }],
    reads: { net: "net" },
    glsl: ({ floor }) => `${place(floor)}
  vec4 $background(vec2 uv) {
    vec4 place = $floorAt(uv);
    vec2 at = place.xy;
    float foot = max(place.z, place.w), bare = 1.;${FLOORS[floor]}
    vec3 net = texture($net, uv).rgb;
    float lit = mix(1., 1.35 * exp(-1.6 * $away(uv) * $away(uv)), $falloff), even = luma(net);
    // The palette goes from no light to a thread at its brightest.
    vec3 light = $colors(clamp(1. - exp(-.44 * lit * pow(even, 1.5) * bare), 0., 1.));
    light *= mix(vec3(1.), net / max(even, 1e-3), ramp(even, .2, 1.2)) * mix(1., bare, .6);
    return vec4(light, 1.);
  }`,
});
