import { choice, defineBackground, main, number, palette, percent } from "../../engine/contract.ts";

/**
 * What the sun goes through before the wall. `q` is measured on the wall, already slanted, with 0 in the
 * middle of the light; `b` is how wide the edges of its shadow are.
 */
const WINDOWS = {
  none: "1.",
  panes: `sunStrip(q.x, .52, b) * sunStrip(q.y, .4, b)
    * (1. - sunStrip(abs(q.x) - .173, .011, b)) * (1. - sunStrip(q.y - .1, .011, b))`,
  blinds: `sunStrip(q.x, .78, b) * sunSlats(q.y / .085, .56, b / .085)
    * (1. - sunStrip(abs(q.x + .1) - .36, .0025, b))`,
  arch: `$arch(vec2(q.x - .47 * clamp(round(q.x / .47), -1., 1.), q.y), b)`,
  round: "sunEdge(.42 - length(q), b)",
};

interface Plant {
  /** Twigs of a bough, leaves of a twig, and how many of these can reach one point. */
  twigs: number;
  leaves: number;
  near: number;
  /** Places along a leaf where it is measured: twice this and one more. */
  blur: number;
  /** Lengths in short sides, and half of the width of a leaf as a part of its length. */
  bough: number;
  twig: number;
  leaf: number;
  width: number;
  /** Angle of a leaf with its twig, at the base and at the tip. */
  open: number;
  close: number;
  stem: number;
  trunk: number;
  /** Angle of a twig with its bough, at the base and at the tip. */
  splay: readonly [number, number];
  /** Where a bough starts, which way it grows and how it bends. `top` is the upper edge of the picture. */
  grows: string;
}
const HANGS = `
    vec2 root = vec2(-.35 + 1.05 * fract(float(j) * .381966 + .3), 0.);
    root.y = top + root.x * slant + .1 + .1 * a.y;
    float heading = -1.66 - .8 * a.x, bend = (c.y - .5) * 1.6, start = 0.;`;
const RISES = `
    vec2 root = vec2(-.42 + .9 * fract(float(j) * .381966 + .3), -.7);
    float heading = 1.45 + .35 * (a.x - .5), bend = (c.y - .5) * .7, start = -2.;`;
const PLANTS: Record<string, Plant> = {
  laurel: {
    twigs: 8, leaves: 9, near: 10, blur: 2, bough: .8, twig: .3, leaf: .1, width: .19,
    open: 1.05, close: .2, stem: .0035, trunk: .007, splay: [1, .1], grows: HANGS,
  },
  palm: {
    twigs: 1, leaves: 56, near: 28, blur: 1, bough: .9, twig: .9, leaf: .3, width: .03,
    open: 1.1, close: .2, stem: .005, trunk: 0, splay: [0, 0], grows: HANGS,
  },
  bamboo: {
    twigs: 9, leaves: 5, near: 6, blur: 2, bough: 1.35, twig: .17, leaf: .19, width: .065,
    open: .75, close: .1, stem: .0035, trunk: .01, splay: [2.1, 1], grows: RISES,
  },
};

const f = (value: number) => value.toFixed(4);

export default defineBackground({
  label: "Window Light",
  about: "Sun through a window, with the shadows of leaves moving on the wall.",
  family: "Light",
  version: 1,
  loop: 24,
  still: 5,
  controls: {
    window: main(choice("Window", { none: "None", panes: "Panes", blinds: "Blinds", arch: "Arch", round: "Round" }, "panes")),
    plant: main(choice("Leaves", { laurel: "Laurel", palm: "Palm", bamboo: "Bamboo" }, "laurel")),
    density: main(percent("Leaf density", 60)),
    angle: number("Sun angle", { unit: "°", min: -50, max: 50, default: 18, step: 1 }),
    softness: percent("Shadow softness", 48),
    breeze: percent("Breeze", 45),
    texture: percent("Wall texture", 40),
    colors: palette("Colors", [[0, "#b3b0b5"], [0.35, "#ccc7c6"], [0.7, "#fbd6a8"], [1, "#fff7ea"]]),
  },
  variants: {
    "morning-plaster": { label: "Morning Plaster", tone: "light", values: {} },
    blinds: {
      label: "Blinds",
      tone: "light",
      values: {
        window: "blinds", density: 20, angle: 24, softness: 60,
        colors: [[0, "#8f969b"], [0.35, "#b2b6b8"], [0.7, "#e2d6c6"], [1, "#fbf7ef"]],
      },
    },
    palm: {
      label: "Palm",
      tone: "light",
      values: {
        window: "none", plant: "palm", density: 50, angle: 8, softness: 50,
        colors: [[0, "#b48d88"], [0.35, "#d0a69b"], [0.7, "#f8cbb0"], [1, "#ffecdf"]],
      },
    },
    "late-gold": {
      label: "Late Gold",
      tone: "dark",
      values: {
        window: "arch", density: 40, angle: -14, softness: 48,
        colors: [[0, "#140d0e"], [0.35, "#40211b"], [0.7, "#d9531a"], [1, "#ffc878"]],
      },
    },
    "moon-gate": {
      label: "Moon Gate",
      tone: "dark",
      values: {
        window: "round", plant: "bamboo", density: 50, angle: -10, softness: 40,
        colors: [[0, "#090c13"], [0.35, "#1a2333"], [0.7, "#6583ab"], [1, "#d5dfec"]],
      },
    },
  },
  passes: [
    {
      name: "shade",
      size: 720,
      glsl: ({ window, plant }) => {
        const { twigs, leaves, near, blur, bough, twig, leaf, width, open, close, stem, trunk, splay, grows } = PLANTS[plant]!;
        return `
  const float $TURN = 6.2831853;

  float $arch(vec2 q, float b) {
    return sunEdge(.18 - length(vec2(q.x, max(q.y - .18, 0.))), b) * sunEdge(q.y + .44, b);
  }

  mat2 $rotate(float angle) { float c = cos(angle), s = sin(angle); return mat2(c, -s, s, c); }

  /** Gusts cross the picture: 0 calm, 1 strong. */
  float $gust(float at) {
    float turn = $TURN * uPhase;
    return .5 + .3 * sin(turn - at) + .2 * sin(2. * turn - 1.7 * at + 1.);
  }

  /** How much of the sun a leaf covers. p goes from its base, in 0, to its tip in +x. */
  float $leaf(vec2 p, float size, float w, float bend, float b) {
    p.y -= bend * p.x * p.x / size;
    float dark = 0., blunt = .5 * b / size;
    // Across, the strip is exact. Along, a few places. The base opens slowly when it is out of focus:
    // otherwise each place shows as a line.
    for (int k = -${blur}; k <= ${blur}; k++) {
      float u = clamp((p.x + ${f(0.4 / blur)} * b * float(k)) / size, 0., 1.);
      dark += sunStrip(p.y, w * 2.6 * u / sqrt(u + blunt) * (1. - u), b);
    }
    return dark / ${f(2 * blur + 1)};
  }

  /** Light that gets through a twig with its leaves. */
  float $twig(vec2 p, float size, float bend, float b, uint bits, float wind) {
    vec2 at = unroll(p, bend);
    float reach = ${f(leaf)} * size / ${f(twig)} * 1.3, gap = size / ${f(leaves)};
    if (at.x < -b - .2 * reach || at.x > size + reach + b || abs(at.y) > reach + b) return 1.;
    float light = 1. - sunStrip(at.y, ${f(stem)} * (1.2 - at.x / size), b) * sunStrip(at.x - .5 * size, .5 * size, b);
    float first = min(ceil((at.x + b) / gap), ${f(leaves)});
    for (int n = 0; n < ${near}; n++) {
      float i = first - float(n), along = i / ${f(leaves)};
      if (i < 0.) break;
      uint own = hash(uvec2(bits, i));
      vec3 a = random3(own), c = random3(hash(uvec2(own, 5)));
      float side = mod(i, 2.) < .5 ? 1. : -1.;
      float angle = side * mix(${f(open)}, ${f(close)}, along * along) * (.75 + .5 * a.x);
      angle += wind * .3 * sin($TURN * (uPhase * (9. + floor(7. * a.y)) + a.z));
      float grown = ${f(leaf)} * size / ${f(twig)} * (.7 + .5 * a.y) * mix(1.1, .75, along * along);
      vec2 q = $rotate(angle) * (at - vec2(i * gap, 0.));
      light *= 1. - $leaf(q, grown, grown * ${f(width)} * (.45 + .6 * c.x), .5 * c.y - .25, b);
    }
    return light;
  }

  /** Light that gets through a bough. */
  float $bough(vec2 q, int j, float focus, float slant, float top) {
    uint bits = hashCell(vec2(j, 0), $seed(1));
    vec3 a = random3(bits), c = random3(hash(uvec2(bits, 3)));
    // The first ones almost touch the wall. The last ones are far: larger and out of focus.
    float far = fract(float(j) * .618 + .12);
    far *= far;
    float b = max(focus * (.2 + 2.6 * far), 1.5 * uTexel), grow = .85 + .7 * far;
    float gust = $breeze * $gust(6. * a.x + 2. * far);
    float sway = gust * (.2 + .09 * sin($TURN * (uPhase * (5. + floor(3. * a.y)) + a.z)));
    ${grows}
    vec2 p = $rotate(heading - sway) * (q - root) / grow;
    b /= grow;
    bend += 1.5 * sway;
    if (abs(bend) < .002) bend = .002;
    float size = ${f(bough)} * (.8 + .4 * c.x);
    // The last one comes in little by little.
    p.x += 1.3 * size * (1. - min(10. * $density - float(j), 1.));
    ${twigs === 1
      ? `return $twig(p, size, bend, b, bits, gust);`
      : `vec2 at = unroll(p, bend);
    if (abs(at.y) > ${f(1.2 * twig + 1.5 * leaf)} + b) return 1.;
    float light = 1. - sunStrip(at.y, ${f(trunk)} * (1.3 - max(at.x, 0.) / size), b) * sunStrip(at.x - .5 * (start + size), .5 * (size - start), b);
    for (int k = 0; k < ${twigs}; k++) {
      uint own = hash(uvec2(bits, k + 11));
      vec3 e = random3(own);
      float along = (float(k) + .7 + .5 * e.x) / ${f(twigs)}, turned = bend * along * size;
      vec2 from = vec2(sin(turned), 1. - cos(turned)) / bend;
      float side = k % 2 == 0 ? 1. : -1.;
      float angle = turned + side * mix(${f(splay[0])}, ${f(splay[1])}, along * along) * (.6 + .6 * e.y);
      angle += gust * .2 * sin($TURN * (uPhase * (6. + floor(4. * e.z)) + e.y));
      light *= $twig($rotate(angle) * (p - from), ${f(twig)} * mix(1.15, .7, along), side * (-.05 - .85 * e.z), b, own, gust);
      if (light < .004) break;
    }
    return light;`}
  }

  vec4 $main(vec2 uv) {
    // On a desktop the light falls to one side. On a phone, high, with room below.
    vec2 middle = vec2(.36 * (uFrame.x - .9), .5 * uFrame.y - mix(.5, .62, ramp(uFrame.y, 1., 1.6)));
    vec2 q = centered(uv) - middle - vec2(-.12, .1) * uScroll;
    // As the page goes down, the sun does too: its light climbs the wall and tilts.
    float slant = tan($angle) - .12 * uScroll, top = .5 * uFrame.y - middle.y;
    q.y += q.x * slant;
    q.x -= .35 * slant * q.y;
    float focus = .004 + .05 * $softness;
    float b = max(focus * (.35 + 1.1 * ramp(q.x, -.7, .8)), 1.5 * uTexel);
    float light = ${WINDOWS[window]};
    int boughs = int(ceil(10. * $density - .001));
    if (light > .002) for (int j = 0; j < boughs; j++) light *= $bough(q, j, focus, slant, top);
    // Old glass is never flat.
    light *= 1. + .16 * noise2(q * vec2(5., 2.3), $seed(3), 0.).x;
    return vec4(light, 0., 0., 1.);
  }`;
      },
    },
    {
      // The light that the lit wall gives to the rest of it.
      name: "bounce",
      size: 72,
      reads: { shade: "shade" },
      glsl: `vec4 $main(vec2 uv) {
    vec2 sum = vec2(0.);
    for (int y = -6; y < 7; y++) for (int x = -6; x < 7; x++) {
      vec2 off = vec2(x, y) / 6.;
      float weight = exp(-4. * dot(off, off));
      sum += vec2(texture($shade, uv + off * .65 / uFrame).r, 1.) * weight;
    }
    return vec4(sum.x / sum.y, 0., 0., 1.);
  }`,
    },
  ],
  reads: { shade: "shade", bounce: "bounce" },
  glsl: `vec4 $background(vec2 uv) {
    float sun = texture($shade, uv).r, bounce = texture($bounce, uv).r;
    vec2 p = centered(uv);
    // Plaster: the marks of the trowel, and grit. The sun grazes it; the light in the shade has no direction.
    vec3 slope = noiseSlope(p * vec2(3., 7.), $seed(5), 0.) + .3 * noiseSlope(p * vec2(11., 17.), $seed(7), 0.);
    for (float fine = 140.; fine < 600.; fine *= 1.9) {
      slope += .4 * noiseSlope(p * fine, $seed(6), 0.) * detailFade(uTexel * fine);
    }
    float bump = 1. + .13 * $texture * dot(slope.yz, vec2(.8, .6)) * (.35 + .65 * sun);
    float open = clamp(.1 + .3 * uv.x + .2 * uv.y + .8 * bounce, 0., 1.);
    vec3 shade = $colors(.35 * open);
    vec3 lit = $colors(mix(.8, 1., ramp(.6 * uv.x + .8 * uv.y, .1, 1.1)));
    vec3 light = mix(shade, lit, sun);
    // Where the sun is half hidden its light is warmer.
    light = mix(light, $colors(.7), 1.2 * sun * (1. - sun));
    return vec4(light * bump, 1.);
  }`,
});
