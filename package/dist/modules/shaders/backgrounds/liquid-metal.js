import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * What the masses are made of. It gets the place `p`; its `body`, as `$mass` gives it; the height of its
 * surface, `z`; `n`, where it looks at, and `wide`, how much that turns in a pixel; and `light`, the wall
 * behind. It leaves in `skin` the color there.
 */
const FINISHES = {
    // 0 to .75 are what the metal reflects, from the dark of the studio to its lights, and 1 is the wall.
    chrome: {
        wall: `return $colors(1.) * (1.04 - .16 * dot(q - centered($place), vec2(.5, -.8)));`,
        skin: `
      vec3 way = reflect(normalize(vec3(.35 * p, -1.)), n);
      float blur = .012 + wide;
      vec3 skin = $shine(way, blur);
      // Near another mass, that is what is seen in this one. How deep the reflection gets into it, for how far it
      // has gone, says how much: measured between the steps too, or each step would draw a ring.
      float far = 0., stride = .02 * $large, most = -1e3, last = -1e3, past = -1e3, from = 0., to = -1.;
      for (int i = 0; i < 14; i++) {
        float next = far + stride;
        vec3 at = vec3(p, z) + way * next;
        float deep = ($mass(at.xy).x - at.z * at.z) / next;
        if (i > 1 && last >= past && last > deep) {
          float peak = last + .125 * (deep - past) * (deep - past) / (2. * last - past - deep);
          if (to < 0. && peak > most) from = far;
          most = max(most, peak);
        }
        if (to < 0. && deep > 0.) { from = far; to = next; }
        past = last;
        last = deep;
        far = next;
        stride *= 1.33;
      }
      most = max(most, last);
      if (most > 0.) {
        for (int i = 0; i < 6 && to > 0.; i++) {
          vec3 at = vec3(p, z) + way * .5 * (from + to);
          if ($mass(at.xy).x < at.z * at.z) from = .5 * (from + to); else to = .5 * (from + to);
        }
        vec3 at = vec3(p, z) + way * from, other = normalize(vec3($mass(at.xy).yz, at.z) + 1e-5);
        skin = mix(skin, .8 * $shine(reflect(way, other), 3. * blur + .08), ramp(most, 0., $large * (.2 + 2. * blur)));
      }`,
    },
    glass: {
        wall: `
      vec2 at = q - centered($place);
      float wave = dot(at, vec2(.8, .6)) + .12 * sin(3. * at.y - 2. * at.x + 6.2831853 * uPhase);
      return $colors(.5 + .5 * sin(3.4 * wave));`,
        skin: `
      // A thick drop turns over what is behind, each color by a different amount.
      float bent = dot(n.xy, n.xy);
      vec3 skin = vec3(0.), all = vec3(0.);
      for (int i = 0; i < 6; i++) {
        float at = (float(i) + .5) / 6.;
        vec3 weight = spectrum(at);
        skin += weight * $wall(p - body.yz * (1.1 + .9 * bent) * (1. + .5 * $dispersion * (.5 - at)));
        all += weight;
      }
      vec3 way = reflect(vec3(0., 0., -1.), n), seen = studioLight(way, $studio, .02 + wide);
      float back = .05 + .95 * pow(1. - n.z, 4.);
      skin = skin / all * (1. - .35 * bent * bent) * (1. - back) + back * (.35 + seen.x) + .5 * seen.y + .35 * seen.z;`,
    },
    wax: {
        wall: `
      vec3 liquid = mix($colors(.25), $colors(0.), ramp(q.y, -.8, .45)) + .5 * $colors(.5) * exp(-7. * (q.y + .5 * uFrame.y));
      // More of it further back, out of focus.
      vec3 body = $mass(vec2(.9 * q.y + .1, q.x - .5 * $place.x) * 1.15);
      float soft = ramp(body.x / ($large * $large), -.25, .35);
      return mix(liquid, .45 * $wax(q, normalize(vec3(body.zy, .5 * $large)), 0.), .75 * soft);`,
        skin: `
      vec3 skin = $wax(p, n, 1.);
      skin += .05 * studioLight(reflect(vec3(0., 0., -1.), n), $studio, .3).y;`,
    },
};
/**
 * Masses of liquid that touch and join. Each one is a ball, exact when it is alone: the surface is where
 * the sum of exp((radius² - distance²) / join) is 1. As all are at the same depth, that says at once how
 * high it is and where it looks at, with no steps to walk and a clean edge.
 */
export default defineBackground({
    label: "Liquid Metal",
    about: "A few drops of mercury, glass or lamp wax that join and part, with the lights of a photo studio on them.",
    family: "Matter",
    version: 1,
    loop: 36,
    still: 6,
    controls: {
        finish: main(choice("Finish", { chrome: "Chrome", glass: "Glass", wax: "Wax" }, "chrome")),
        blobs: main(count("Blobs", 5, 2, 12)),
        coverage: main(percent("Coverage", 45, 90, 15)),
        merge: percent("Merge", 55),
        place: point("Center", 71, 50),
        studio: number("Studio light", { min: -180, max: 180, default: 0, unit: "°", step: 1 }),
        dispersion: percent("Dispersion", 15),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#0c0e12"],
            [0.4, "#7d858f"],
            [0.75, "#ffffff"],
            [1, "#e3e5e8"],
        ]),
    },
    variants: {
        chrome: { label: "Chrome", tone: "light", seed: 1, values: {} },
        mercury: {
            label: "Mercury",
            tone: "dark",
            seed: 3,
            values: { blobs: 7, colors: [[0, "#020203"], [0.4, "#4a5260"], [0.75, "#eef4ff"], [1, "#08090c"]] },
        },
        "clear-glass": {
            label: "Clear Glass",
            tone: "light",
            seed: 4,
            values: { finish: "glass", merge: 60, dispersion: 40, colors: [[0, "#f7f1e6"], [0.4, "#f6cfa4"], [0.7, "#ea8f6c"], [1, "#a9cbd2"]] },
        },
        "warm-lamp": {
            label: "Warm Lamp",
            tone: "dark",
            values: { finish: "wax", blobs: 8, merge: 60, coverage: 40, colors: [[0, "#14061e"], [0.25, "#5a1238"], [0.5, "#c22a12"], [0.8, "#ff8a1e"], [1, "#ffe08a"]] },
        },
        gilt: {
            label: "Gilt",
            tone: "dark",
            seed: 2,
            values: { blobs: 4, coverage: 70, merge: 70, place: [80, 28], colors: [[0, "#1c0a02"], [0.4, "#b0701c"], [0.75, "#ffe9b0"], [1, "#0f2a24"]] },
        },
    },
    passes: [
        {
            // Where each mass is, once for the whole picture: a texel for each, in two parts, since one alone jumps.
            name: "bodies",
            size: 4,
            glsl: ({ finish }) => `vec4 $main(vec2 uv) {
        ivec2 cell = ivec2(uv * uSize);
        int i = cell.y * int(uSize.x) + cell.x;
        float turn = 6.2831853 * uPhase, size = .6 * $coverage;
        uint bits = hashCell(vec2(i, 0), $seed(1));
        vec3 a = random3(bits), b = random3(hash(uvec2(bits, 3)));
        // Around the largest one, as near as to touch it now and then.
        float far = i == 0 ? 0. : size * (.95 + .75 * a.x), angle = 6.2831853 * a.y + 2.39996 * float(i);
        vec2 at = far * vec2(cos(angle), sin(angle));
        at += ${finish === "wax" ? "vec2(.05, .55 * uFrame.y * (i == 0 ? .3 : 1.))" : "size * (i == 0 ? .12 : .42)"} * vec2(sin(turn * (b.y > .6 ? 2. : 1.) + 6.2831853 * a.z), sin(turn + 6.2831853 * b.x));
        at += centered($place);
        if (i == int($blobs) - 1) at = mix(at, centered(uPointer.xy), $pointer * uPointer.z);
        vec2 part = floor(at * 64.) / 64.;
        return vec4(part, at - part);
      }`,
        },
    ],
    reads: { bodies: "bodies" },
    glsl: ({ finish }) => `
  float $large;

  /** What is at p: in x the square of how high its surface is, less than 0 outside, and in yz how it leans. */
  vec3 $mass(vec2 p) {
    float turn = 6.2831853 * uPhase, join = $large * $large * (.03 + .5 * $merge * $merge);
    // Liquid in no hurry: never a perfect ball.
    vec2 push = 3.1 * p.yx / (.4 + $large) + vec2(turn, 2. - turn), bend = .22 * cos(push);
    p += .071 * (.4 + $large) * sin(push);
    int wide = textureSize($bodies, 0).x;
    vec3 sum = vec3(0.);
    float all = 1e-30;
    for (int i = 0; i < int($blobs); i++) {
      vec4 body = texelFetch($bodies, ivec2(i % wide, i / wide), 0);
      vec2 d = p - body.xy - body.zw;
      float radius = $large * (.13 + .87 * exp(-.55 * float(i))), weight = exp(clamp((radius * radius - dot(d, d)) / join, -60., 80.));
      sum.yz += weight * d;
      all += weight;
    }
    vec2 lean = sum.yz / all;
    return vec3(join * log(all), lean + bend.yx * lean.yx);
  }

  vec3 $shine(vec3 way, float blur) {
    vec3 seen = studioLight(way, $studio, blur);
    // The large light opens in colors at its sides, as in a prism.
    vec3 aside = vec3(0.), all = vec3(0.);
    for (int i = 0; i < 7; i++) {
      float at = (float(i) + .5) / 7.;
      vec3 weight = spectrum(at);
      aside += weight * studioLight(normalize(way + vec3(.24 * $dispersion * (at - .5), 0., 0.)), $studio, blur + .03 * $dispersion).y;
      all += weight;
    }
    aside /= all;
    vec3 room = mix($colors(.72 * seen.x), $colors(1.) * .8, .6 * ramp(-way.z, .3, 1.));
    return room + $colors(.75) * (1.25 * aside + .8 * seen.z);
  }

  vec3 $wax(vec2 p, vec3 n, float near) {
    float under = .5 - .5 * n.y, thin = 1. - n.z;
    float tone = .3 + .55 * under * under + .3 * thin * under + .25 * exp(-1.6 * (p.y + .5)) * under;
    tone *= mix(.7, 1., near);
    // It gets to the last color little by little, or the belly comes out flat.
    return $colors(max(tone / sqrt(sqrt(1. + tone * tone * tone * tone)), .3));
  }

  vec3 $wall(vec2 q) {${FINISHES[finish].wall}
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    $large = .6 * $coverage;
    vec3 body = $mass(p), light = $wall(p);
    ${finish === "wax"
        ? ""
        : `float shade = $mass(p + .5 * $large * vec2(-.5, .8)).x / ($large * $large);
    light *= 1. - .45 * ramp(shade, -.9, .7);`}
    float z = sqrt(max(body.x, 0.)), cover = edge(body.x / max(2. * length(body.yz), 1e-4), uTexel);
    vec3 n = normalize(vec3(body.yz, z + 1e-5));
    // How much it turns within a pixel: at the edge, and in the crease where two meet.
    float wide = max(2.5 * uTexel / max(z, 2. * uTexel), length(fwidth(n)));
    if (cover > 0.) {
      ${FINISHES[finish].skin}
      light = mix(light, skin, cover);
    }
    return vec4(light, 1.);
  }`,
});
