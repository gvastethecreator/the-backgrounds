import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/** How far behind the picture the beams meet, how much air is lit without them, and what is seen besides them. */
const PLACES = {
    opening: { back: ".4", air: "0.", scene: "" },
    lamp: { back: ".045", air: "0.", scene: "" },
    water: {
        back: "2.2",
        air: ".28 * exp(1.6 * (uv.y - 1.))",
        scene: `
    // The surface from below: the ripples get flatter and closer the farther they are.
    float deep = max(.5 * uFrame.y - p.y, 0.) + .035, near = p.x - centered($source).x;
    vec2 at = vec2(near, 1.) * vec2(.16, .2) / deep;
    vec2 ripple = noise2(at + .35 * noise2(at * 1.7, $seed(21), 2. * turn), $seed(20), turn * 2.);
    float seen = exp(-9. * deep) * exp(-2.2 * near * near);
    light += seen * (.5 + 2.6 * exp(-9. * abs(ripple.x)) + 1.3 * exp(-16. * abs(ripple.y))) * detailFade(.3 * uTexel / (deep * deep));`,
    },
    trees: {
        back: ".5",
        air: ".5 + .35 * exp(-1.6 * length(off))",
        scene: `
    float up = uv.y * uFrame.y;
    for (int k = 0; k < 4; k++) {
      // From the farthest row to the nearest: fewer, thicker and darker.
      float n = float(k), apart = .06 * exp2(.75 * n), x = p.x / apart + 31.7 * n, cover = 0., soft = .0016 + .0007 * n * n;
      for (int j = -1; j < 2; j++) {
        vec2 cell = vec2(floor(x) + float(j), k);
        vec3 a = random3(hashCell(cell, $seed(20))), b = random3(hashCell(cell, $seed(21)));
        if (a.z < .25 + .12 * n) continue;
        float lean = (a.y - .5) * .07, middle = (cell.x + .25 + .5 * a.x - 31.7 * n) * apart + lean * up + .003 * sin(7. * up + 6.28 * b.x);
        float wide = .0042 * exp2(.8 * n) * (.65 + .7 * b.y) * (1.15 - .4 * up / uFrame.y) * (1. + .5 * exp(-14. * max(up - .2 * uFrame.y + .05 * n, 0.)));
        cover = max(cover, softBand(p.x - middle, wide, soft));
      }
      float ground = uFrame.y * (.2 - .05 * n) + .035 * exp2(.4 * n) * noise2(vec2(p.x * 1.3 + 5. * n, n), $seed(22), 0.).x;
      cover = max(cover, .75 * softEdge(ground - up, .003 + .002 * n));
      // Mist fills the air between one row and the next, more near the ground and in the light.
      float mist = .16 + .17 * n;
      light *= 1. - cover * mist * exp(-.5 * light) * (.35 + .65 * ramp(up, .0, .5));
    }`,
    },
};
/**
 * Light that is only seen because there is something in the air. Each beam has a soft edge that opens with the
 * way it has made, goes through its own depth of the smoke and is lost in it.
 */
export default defineBackground({
    label: "God Rays",
    about: "Shafts of light come in from one side and fade in the dust, as the sun in an attic.",
    family: "Light",
    version: 1,
    loop: 36,
    still: 6,
    controls: {
        through: choice("Comes through", { opening: "An opening", lamp: "A lamp", water: "Water", trees: "Trees" }, "opening"),
        source: main(point("Source", 16, 100)),
        beams: main(count("Beams", 9, 1, 24)),
        spread: number("Spread", { unit: "°", min: 10, max: 180, default: 85, step: 1 }),
        softness: percent("Softness", 45),
        haze: main(percent("Smoke", 60)),
        reach: percent("Reach", 110, 200, 20),
        dust: percent("Dust", 45),
        colors: palette("Dark, air, light", [[0, "#0a0705"], [0.3, "#3d2413"], [0.68, "#c98040"], [1, "#fff0d2"]]),
    },
    variants: {
        attic: { label: "Attic Light", tone: "dark", seed: 2, values: {} },
        followspot: {
            label: "Follow Spot",
            tone: "dark",
            values: {
                through: "lamp", source: [66, 100], beams: 1, spread: 38, softness: 22, reach: 160, haze: 70, dust: 35,
                colors: [[0, "#07080a"], [0.3, "#22262d"], [0.7, "#949ca5"], [1, "#fffaf0"]],
            },
        },
        underwater: {
            label: "Underwater",
            tone: "dark",
            seed: 6,
            values: {
                through: "water", source: [64, 100], beams: 14, spread: 62, softness: 40, haze: 35, reach: 90, dust: 30,
                colors: [[0, "#01080f"], [0.3, "#043347"], [0.7, "#2f9fa8"], [1, "#e6fff2"]],
            },
        },
        mist: {
            label: "Morning Mist",
            tone: "light",
            seed: 6,
            values: {
                through: "trees", source: [80, 100], beams: 12, spread: 110, softness: 50, dust: 0, haze: 45,
                colors: [[0, "#6f8078"], [0.45, "#c3cdc5"], [0.75, "#e6e9dd"], [1, "#fffdf3"]],
            },
        },
        projector: {
            label: "Projector",
            tone: "dark",
            seed: 2,
            values: {
                through: "lamp", source: [100, 74], beams: 22, spread: 34, softness: 10, haze: 85, reach: 200, dust: 55,
                colors: [[0, "#08060d"], [0.25, "#2b1840"], [0.6, "#b0538f"], [0.85, "#ffb9a8"], [1, "#fff6ee"]],
            },
        },
    },
    passes: [
        {
            name: "air",
            size: 540,
            glsl: ({ through }) => {
                const { back, air, scene } = PLACES[through];
                return `vec4 $main(vec2 uv) {
        float turn = 6.2831853 * uPhase;
        vec2 p = centered(uv), source = centered($source), off = p - source;
        // It looks across the picture. From a side the beams meet farther out, and in the middle it is a lamp.
        vec2 axis = normalize(-source * vec2(1.2, 1.9) - vec2(.001, .15)), side = abs($source - .5);
        float back = ${back} * ramp(max(side.x, side.y), .3, .5) + .01;
        vec2 way = off + axis * back;
        float far = length(way), gone = max(far - back, 0.), longest = $reach * max(uFrame.x, uFrame.y);
        float angle = atan(axis.x * way.y - axis.y * way.x, dot(axis, way));
        ${through === "water" ? "angle += .012 * noise2(vec2(5. * p.x, 2.5 * p.y), $seed(5), 2. * turn).x * min(4. * gone, 1.);" : ""}

        vec2 q = mat2(1.92, 1.44, -1.44, 1.92) * p + .14 * vec2(cos(turn), sin(turn));
        q += .35 * noise2(q * .9, $seed(1), turn);

        float light = 0.;
        // An edge blurs with the way from where the light was cut.
        float blur = $softness * (.01 + .13 * gone) / far + .0015 + .012 * gone;
        float grain = noise2(vec2(angle * 16., 0.), $seed(4), turn).x * exp(-60. * blur * blur)
          + .7 * noise2(vec2(angle * 43., 9.), $seed(4), turn).x * exp(-420. * blur * blur);
        for (int i = 0; i < int($beams); i++) {
          uint bits = hashCell(vec2(i, 0), $seed(2));
          vec3 a = random3(bits), b = random3(hash(uvec2(bits, 3)));
          float middle = ((float(i) + .5 + .8 * (a.x - .5)) / $beams - .5) * $spread + .015 * sin(turn + 6.28 * b.x);
          float wide = $spread / $beams * mix(.5, .1 + .34 * b.y, min(.5 * ($beams - 1.), 1.));
          float beam = softBand(angle - middle, wide, blur);
          if (beam < .002) continue;
          float strong = mix(1., .2 + 1.3 * a.y * a.y, min(.3 * ($beams - 1.), 1.));
          strong *= 1. + .25 * sin(turn * (1. + floor(2. * b.z)) + 6.28 * a.z);
          // Each one goes through its own depth of the smoke.
          vec2 depth = 2.4 * (random2(hash(uvec2(bits, 7))) - .5);
          float smoke = fbm2(q + depth, 5, .6, $seed(3), turn, 2.4 * uTexel).x;
          float lost = 1. - exp(-1.2 * gone / longest);
          light += beam * strong * mix(1., 1.9 * ramp(smoke, -.5 + .4 * lost, .42 + .2 * lost), $haze);
        }
        light *= 1. + 1.1 * grain;
        light *= exp(-1.3 * gone / longest) * inversesqrt(1. + 2. * gone);
        // Looking into the light the air is much brighter.
        float glow = scatter(.25 / length(vec2(.25, length(off))), .7);
        light = 1.45 * light * (.75 + .3 * glow) + .1 * glow + ${air};
        ${scene}
        return vec4(light, 0., 0., 1.);
      }`;
            },
        },
    ],
    reads: { air: "air" },
    glsl: `
  /** Specks of dust that shine as much as the light where they float. The near ones are out of focus. */
  float $specks(vec2 p, float size, float radius, float blur, uint seed) {
    float turn = 6.2831853 * uPhase, light = 0.;
    vec2 at = p / size, corner = floor(at - .5);
    for (int j = 0; j < 4; j++) {
      vec2 cell = corner + vec2(j & 1, j >> 1);
      uint bits = hashCell(cell, seed);
      vec3 a = random3(bits), b = random3(hash(uvec2(bits, 5)));
      if (b.z >= $dust) continue;
      float lap = turn + 6.2831853 * a.z;
      vec2 middle = cell + a.xy + .22 * vec2(sin(lap), cos(lap + 2. * b.x));
      float own = radius * (.5 + b.x);
      float disc = softDisc(p - middle * size, own, blur * own);
      if (disc < .001) continue;
      float lit = textureLod($air, middle * size / uFrame + .5, 0.).x;
      light += disc * (.12 + b.y * b.y) * (1. + .5 * sin(2. * lap)) * min(lit * (1. + 2. * lit), 2.);
    }
    return light;
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    float light = spread($air, uv).x;
    light += 3.5 * $specks(p, .05, .0014, .5, $seed(10)) + 1.7 * $specks(p, .12, .0035, .4, $seed(11))
      + .5 * $specks(p, .3, .018, .2, $seed(12));
    return vec4($colors(1. - exp(-light)), 1.);
  }`,
});
