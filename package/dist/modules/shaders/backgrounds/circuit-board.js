import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
import { shrinking, SIX, SOFTENED } from "../lib/pyramid.js";
/**
 * The traces of a chip. Lengths are in traces, and each side of the chip is worked out as if it looked up: `s` goes away
 * from it and `v` sideways from its middle.
 *
 * The traces leave in groups, and each group turns 45 degrees outwards three times. The outer one turns before the
 * inner one and goes farther, so they part and never cross. In a turn the outer trace starts a bit earlier, by the
 * tangent of 22.5 degrees, and that keeps them as far apart as in the straights: so `k`, the place counted in traces,
 * is also the distance across them. `along` is the way that a signal has done from the chip, turns included.
 */
const TRACES = `
  const float $STEP = 34.;

  /** Whether a trace is there in its stretch \`n\`. The first one comes from the chip, and each one after is rarer. */
  bool $there(uint group, float lane, float n, float busy) {
    if (n < .5) return random1(hashCell(vec2(lane, 0.), group)) < .5 + .5 * busy;
    return random1(hashCell(vec2(-1., n), group)) < busy * (1.1 - .17 * n) && random1(hashCell(vec2(lane, n), group)) < .5 + .5 * busy;
  }

  /** In x the copper, in y the light that runs along it, and in z the copper that is bare: the rings and the pads. */
  vec3 $traces(vec2 p, float pins, float pixel, float busy, float push, uint seed) {
    vec2 beyond = abs(p) - pins - 1.5;
    bool level = beyond.x > beyond.y;
    vec2 q = level ? p : p.yx;
    float s = level ? beyond.x : beyond.y, v = abs(q.y), wing = (level ? 0. : 1.) + (q.x > 0. ? 2. : 0.) + (q.y > 0. ? 4. : 0.);
    if (s < -.4) return vec3(0.);

    float groups = clamp(floor(pins / 4. + .5), 1., 9.), low = 0., best = 1e3, k = 0., along = 0., lean = 0., first = 0., last = 0., mine = 0.;
    vec3 far = vec3(0.), wide, begin;
    // One half of a side opens more than the other.
    float open = mix(.3, 1.6, random1(hashCell(vec2(wing, 90.), seed)));
    for (float j = 0.; j < groups; j++) {
      vec3 dice = random3(hashCell(vec2(wing, j), seed));
      float high = j == groups - 1. ? pins : 4. * j + 3. + floor(3. * dice.x), middle = .5 * (low + high - 1.), at = v - .5;
      far += (.3 + 1.4 * dice) * vec3(7., 14., 24.) * open / groups;
      vec3 late = s - vec3(2., 20., 48.) - (groups - 1. - j) * vec3(1.5, 2., 3.), turned = late;
      float turning = 0.;
      for (int i = 0; i < 4; i++) {
        turned = clamp(late + .4142 * (at - middle), vec3(0.), far);
        turning = dot(step(vec3(1e-4), turned) * step(turned, far - 1e-4), vec3(1.));
        at -= (at + .5 + dot(turned, vec3(1.)) - v) / (1. + .4142 * turning);
      }
      float away = abs(at - clamp(floor(at + .5), low, high - 1.));
      if (away < best) {
        best = away; k = at; lean = turning; first = low; last = high - 1.; mine = j; wide = far; begin = s - late;
        along = s + .4142 * dot(turned, vec3(1.));
      }
      low = high;
    }

    uint group = hashCell(vec2(wing, mine), seed + 1u);
    vec3 dice = random3(group), turned;
    float copper = 0., bare = 0., light = 0., hole = 0.;
    // A via is wider than its trace, so the neighbors count too.
    for (float n = -1.; n < 1.5; n++) {
      float lane = floor(k + .5) + n, across = abs(k - lane);
      if (lane < first || lane > last) continue;
      float a = along + .8284 * lean * (k - lane);
      // The vias of a group stand in a slanted row.
      float from = $STEP * (.4 + .8 * dice.x) + (dice.y < .5 ? -2. : 2.) * (lane - .5 * (first + last));
      float here = max(floor((a - from) / $STEP) + 1., 0.), near = max(floor((a - from) / $STEP + .5), 0.);
      bool ends = $there(group, lane, near, busy) != $there(group, lane, near + 1., busy);
      float trace = $there(group, lane, here, busy) ? line(across, $width, pixel) : 0.;
      float ring = 0.;
      if (ends) {
        // Where the via is, from the way to it: measured along the trace it would not be round in a turn.
        float to = from + near * $STEP, up = to;
        for (int i = 0; i < 4; i++) {
          turned = clamp(up - begin + .4142 * (lane - .5 * (first + last)), vec3(0.), wide);
          up -= (up + .4142 * dot(turned, vec3(1.)) - to) / (1. + .4142 * dot(step(vec3(1e-4), turned) * step(turned, wide - 1e-4), vec3(1.)));
        }
        float round = length(vec2(s - up, v - lane - .5 - dot(turned, vec3(1.))));
        ring = edge(.62 - round, pixel);
        hole = max(hole, edge(.27 - round, pixel));
      }

      vec3 own = random3(hashCell(vec2(lane, 77.), group));
      float way = own.y < .7 ? -1. : 1., behind = mod(110. * (uPhase * (own.x < .3 ? 1. : 2.) + own.z) + way * a, 110.);
      float signal = ramp($signals + push - own.x, 0., .06) * ramp(behind, 0., 1.) * exp(-behind / (5. + 9. * own.y)) + .2 * push;
      copper = max(copper, max(trace, ring));
      light = max(light, max(trace, ring) * signal);
      bare = max(bare, ring);
    }
    // The pads that hold the chip, on the end of each trace.
    float lane = clamp(floor(v), 0., pins - 1.) + .5;
    float pad = min(edge(.3 - abs(v - lane), pixel), edge(1.5 - s, pixel));
    return vec3(max(copper, pad), light, max(bare, pad)) * (1. - hole);
  }

  vec4 $main(vec2 uv) {
    float pitch = $pitch * uPx, back = 1.5 * pitch;
    vec2 p = centered(uv), middle = centered($focus), hand = p - centered(uPointer.xy);
    float push = $pointer * uPointer.z * exp(-dot(hand, hand) / .04);
    vec3 top = $traces((p - middle) / pitch, max(floor(.5 * $chip / $pitch - 1.5), 2.), uTexel / pitch, $connections, push, $seed(1));
    // The other side of the board, with the traces of a chip that is out of the picture.
    vec2 other = vec2(middle.x < 0. ? 1. : -1., -1.) * (.5 * uFrame + 18. * back);
    return vec4(top, $traces((p - other) / back, 14., uTexel / back, $connections, 0., $seed(2)).x);
  }`;
/** A chip under a microscope: blocks cut from one plan. x is the tone, y a light that comes and goes, and z the inside of a block. */
const DIE = `
  vec4 $main(vec2 uv) {
    float size = $chip * uPx, pixel = uTexel / size;
    vec2 p = (centered(uv) - centered($focus)) / size + .5;
    p.x += .5 * mod(floor(p.y), 2.);
    vec2 low = floor(p), high = low + 1.;
    uint bits = hashCell(low, $seed(1));
    // Each piece is cut in two across its long side, until it is small or lucky.
    for (int i = 0; i < 7; i++) {
      vec2 wide = high - low;
      vec3 dice = random3(bits);
      if (i > 2 && (dice.z < .2 || max(wide.x, wide.y) < .12)) break;
      vec2 cut = low + wide * mix(.3, .7, dice.x), after = step(cut, p);
      if (wide.x > wide.y) {
        if (after.x > .5) low.x = cut.x; else high.x = cut.x;
        bits = hash(uvec2(bits, after.x));
      } else {
        if (after.y > .5) low.y = cut.y; else high.y = cut.y;
        bits = hash(uvec2(bits, after.y + 2.));
      }
    }
    vec3 dice = random3(bits), more = random3(hash(uvec2(bits, 9)));
    vec2 rim = min(p - low, high - p), q = high.x - low.x > high.y - low.y ? p - low : (p - low).yx;
    float inside = min(rim.x, rim.y) - .004, fine = mix(.0055, .011, more.x), seen = detailFade(pixel / fine), tone;
    float live = .3 + .3 * sin(6.2831853 * (uPhase * (1. + floor(2. * more.y)) + more.z));
    vec2 cell = floor(q / fine), part = q / fine - cell;
    if (dice.x < .34) {
      // Memory: rows and columns, with a path every few of them.
      vec2 path = step(vec2(1.), mod(cell, vec2(12., 8.)));
      tone = .12 + mix(.6, .35 + .5 * step(.3, part.x) * step(.3, part.y), seen) * path.x * path.y;
    } else if (dice.x < .72) {
      // Logic: rows of cells, each one as long as it needs.
      float at = q.x / fine * mix(.25, .6, random1(hashCell(vec2(cell.y, 1.), bits)));
      vec3 own = random3(hashCell(vec2(floor(at), cell.y), bits));
      tone = mix(.42, (.1 + .8 * own.x * own.x) * step(.22, part.y), seen);
      live = step(own.y, .4 * $signals) * (.5 + .5 * sin(6.2831853 * (uPhase * (2. + floor(4. * own.z)) + own.x)));
    } else if (dice.x < .88) {
      tone = .08 + .75 * mix(.5, step(.45, part.y), seen);
    } else {
      float ring = .6 * inside / fine;
      tone = .1 + .6 * mix(.4, step(.4, ring - floor(ring)), seen);
    }
    return vec4(tone * (.45 + .75 * dice.y), live * $signals, edge(inside, pixel), 0.);
  }`;
/** What each look draws over `color`, the bare board. `board` is what the pass has left, and `shine` a slow light on the metal. */
const LOOKS = {
    // Light in the dark: thin copper that shows near the chip and where a signal goes by.
    traces: `
    color = mix(color, $colors(.35), .3 * under);
    color = mix(color, $colors(.3 + .16 * near + .2 * shine + .14 * board.z), board.x * mix(.25, 1., near));
    color = mix(color, $colors(.7), 1. - exp(-spill));
    color = mix(color, $colors(.7 + .3 * board.y), min(1.6 * board.y, 1.));
    vec3 top = mix($colors(0.) * .5, $colors(.35), .05 + .2 * ramp(q.y - q.x, -2. * tall, 2. * tall) + .1 * lid);
    color = mix(color, top, body);
    color = mix(color, $colors(.5), (.7 * line(away, 1.2 * uPx, uTexel) + .4 * mark) * (.3 + .7 * ramp(q.y - q.x, -tall, tall)));`,
    // Painted in one color, with the copper raised under the paint and gold where it is bare.
    board: `
    vec2 up = 1.1 * uPx * vec2(-.6, .8) / uFrame, lamp = q - vec2(-.1, .3);
    float slope = texture($board, uv - up).x - texture($board, uv + up).x;
    color *= (.78 + .5 * exp(-.8 * dot(lamp, lamp))) * (1. - .25 * under);
    color = mix(color, $colors(.35), .8 * board.x);
    color = color * max(1. - .6 * slope, 0.) + $colors(.5) * .12 * shine * board.x;
    color = mix(color, $colors(.7) * (.75 - .4 * slope + .5 * shine), board.z);
    color *= 1. - .75 * softEdge(tall + .03 - max(abs(q.x - .02), abs(q.y + .03)), .02);
    color = mix(color, $colors(.8), 1. - exp(-.5 * spill));
    color = mix(color, $colors(.7 + .3 * board.y), min(1.5 * board.y, 1.));
    vec3 top = $colors(0.) * .04 + .006 + .02 * ramp(q.y - .6 * q.x, -1.6 * tall, 1.6 * tall) * (1. + .5 * lid);
    color = mix(color, top + .1 * mark + .1 * line(away + .002, .003, uTexel) * ramp(q.y - q.x, 0., tall), body);`,
    // A plan: lines of one weight on squared paper.
    drawing: `
    float square = 8. * $pitch * uPx;
    vec2 ruled = abs(q / square - floor(q / square + .5)) * square;
    color = mix(color, $colors(.35), .3 * line(min(ruled.x, ruled.y), .8 * uPx, uTexel) + .35 * under);
    color = mix(color, $colors(.7), board.x * mix(.12, 1., near));
    // A signal is a stroke of marker over its trace.
    color = mix(color, $colors(1.), .5 * (1. - exp(-.9 * spill)));
    color = mix(color, $colors(1.), ramp(board.y, .04, .35));
    color = mix(color, mix($colors(0.), $colors(.35), .12), body);
    color = mix(color, $colors(.7), max(max(line(away, 1.6 * uPx, uTexel), .5 * line(away + .012, .8 * uPx, uTexel)), mark));`,
    // Metal so thin that its color changes with the light.
    die: `
    float film = .16 * sin(5. * dot(q, vec2(.7, .5)) + 9. * board.x + 6.2831853 * uPhase);
    float lit = board.x * (.5 + .7 * near) + (.35 * shine + film) * near;
    color = mix(color, $colors(clamp(.8 * lit, 0., .85)), board.z * mix(.13, 1., near));
    color = mix(color, $colors(.85 + .15 * board.y), board.y * board.z * near) + $colors(.7) * .25 * spill * near;`,
};
const controls = {
    look: main(choice("Look", { traces: "Traces", board: "Board", drawing: "Drawing", die: "Die" }, "traces")),
    focus: point("Chip", 74, 48),
    chip: number("Chip size", { min: 40, max: 800, default: 250, unit: "px", step: 2 }),
    pitch: main(number("Trace spacing", { min: 5, max: 40, default: 11, unit: "px", step: 0.5 })),
    width: number("Trace width", { min: 6, max: 70, default: 20, unit: "%", step: 1 }),
    connections: percent("Connections", 65),
    signals: main(percent("Signals", 45)),
    pointer: percent("Pointer", 0),
    colors: palette("Colors", [[0, "#08080a"], [0.35, "#4a2f22"], [0.7, "#ff8a3c"], [1, "#fff3dc"]]),
};
/**
 * A circuit board from above: bundles of traces that leave a chip, turn, part and end in a via, and signals that
 * follow each one of them.
 *
 * A count tells the traces of a bundle, and in some vias a trace is only on one of two sides. The plan of the die is
 * cut in two again and again.
 */
export default defineBackground({
    label: "Circuit Board",
    about: "Bundles of copper traces that leave a chip, turn, part and end in vias, with signals running along them.",
    family: "Line",
    version: 1,
    loop: 24,
    still: 8,
    controls,
    variants: {
        night: { label: "Night Signal", tone: "dark", seed: 7, values: {} },
        blueprint: {
            label: "Blueprint",
            tone: "light",
            seed: 2,
            values: {
                look: "drawing", focus: [79, 66], chip: 170, pitch: 10, width: 11, connections: 75, signals: 70,
                colors: [[0, "#f3f5f8"], [0.35, "#aebfdc"], [0.7, "#2450a8"], [1, "#ff5a26"]],
            },
        },
        classic: {
            label: "Classic Board",
            tone: "dark",
            seed: 6,
            values: {
                look: "board", focus: [70, 36], chip: 300, pitch: 14, width: 38, connections: 85, signals: 25,
                colors: [[0, "#0a3a26"], [0.35, "#13603d"], [0.7, "#d8ae5c"], [1, "#fff4cf"]],
            },
        },
        die: {
            label: "Silicon Die",
            tone: "dark",
            values: {
                look: "die", focus: [72, 52], chip: 520, signals: 40,
                colors: [[0, "#07060d"], [0.3, "#33235c"], [0.6, "#c2577a"], [0.8, "#f2b56b"], [1, "#fff6df"]],
            },
        },
        flex: {
            label: "Flex Cable",
            tone: "light",
            values: {
                look: "board", focus: [100, 0], chip: 420, pitch: 26, width: 55, connections: 100, signals: 45,
                colors: [[0, "#ef7a3a"], [0.35, "#f79c62"], [0.7, "#ffd9a0"], [1, "#fff6e4"]],
            },
        },
    },
    passes: [
        { name: "board", glsl: ({ look }) => (look === "die" ? DIE : TRACES) },
        ...shrinking({ levels: 6, first: "vec4 $main(vec2 uv) { return shrink($picture, uv); }" }).map((pass, i) => i ? pass : { ...pass, reads: { picture: "board" } }),
    ],
    reads: { board: "board", ...SIX },
    glsl: ({ look }) => `
  ${SOFTENED}
  vec4 $background(vec2 uv) {
    vec2 q = centered(uv) - centered($focus);
    vec4 board = texture($board, uv);
    float under = $softened(uv, .005).a, tall = (max(floor(.5 * $chip / $pitch - 1.5), 2.) + 1.4) * $pitch * uPx, near = exp(-2. * dot(q, q));
    float spill = 1.5 * $softened(uv, .01).y + 2.5 * $softened(uv, .035).y;
    float shine = pow(.5 + .5 * sin(4. * dot(q, vec2(.8, -.6)) + 3. * noise2(q * 1.5, $seed(4), 0.).x - 6.2831853 * uPhase), 5.);
    // The body of the chip, its lid, and the dot that tells its first leg.
    vec2 corner = abs(q) - tall + .012;
    float away = length(max(corner, 0.)) + min(max(corner.x, corner.y), 0.) - .012, body = edge(-away, uTexel);
    float inner = max(abs(q.x), abs(q.y)) - .62 * tall, lid = edge(-inner, uTexel);
    float mark = max(.5 * line(inner, uPx, uTexel), edge(.035 * tall - length(q - vec2(-.8, .8) * tall), uTexel));
    // The signals calm down too, away from the chip, where the text goes.
    board.y *= mix(.3, 1., near);
    spill *= mix(.3, 1., near);
    vec3 color = $colors(0.);
    ${LOOKS[look]}
    return vec4(color, 1.);
  }`,
});
