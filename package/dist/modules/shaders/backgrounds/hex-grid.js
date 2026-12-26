import { defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * Six-sided plates that rise and sink in groups, with light that runs in the joints between them.
 *
 * The shadows are exact: from each place a ray goes towards the sun from plate to plate, and what a plate
 * hides depends on how high it is and on how much of it the ray crosses. The light of a joint belongs to
 * no plate: it only depends on the place, so both sides agree.
 */
export default defineBackground({
    label: "Hex Grid",
    about: "Hexagonal plates that rise in groups, with waves of light running through the gaps like an energy shield.",
    family: "Matter",
    version: 1,
    loop: 24,
    still: 7,
    controls: {
        focus: point("Focus", 76, 50),
        size: main(number("Cell size", { min: 24, max: 240, default: 92, unit: "px", step: 1 })),
        gap: number("Gap", { min: 0, max: 20, default: 4, unit: "px", step: 0.5 }),
        relief: main(percent("Relief", 45)),
        wave: main(percent("Joint light", 100)),
        active: percent("Lit cells", 0),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#04070c"], [0.35, "#1c2a3a"], [0.7, "#1fb6e8"], [1, "#e6fbff"]]),
    },
    variants: {
        shield: { label: "Energy Shield", tone: "dark", values: {} },
        relief: {
            label: "Soft Relief",
            tone: "light",
            values: {
                size: 120, gap: 1.5, relief: 70, wave: 0, active: 0,
                colors: [[0, "#8d8f9c"], [0.35, "#f3f0ea"], [0.7, "#ffd9b0"], [1, "#ffffff"]],
            },
        },
        outline: {
            label: "Outline",
            tone: "light",
            values: {
                size: 58, gap: 1, relief: 0, wave: 100, active: 0, pointer: 100,
                colors: [[0, "#f1efec"], [0.35, "#f4f2ef"], [0.65, "#7d86f0"], [1, "#1b1d5e"]],
            },
        },
        signal: {
            label: "Signal Cells",
            tone: "dark",
            values: {
                size: 46, gap: 3, relief: 25, wave: 0, active: 55,
                colors: [[0, "#060507"], [0.35, "#1b181e"], [0.62, "#8a1a14"], [0.8, "#ff4b22"], [1, "#ffdca8"]],
            },
        },
        basalt: {
            label: "Basalt",
            tone: "dark",
            values: {
                size: 110, gap: 1, relief: 100, wave: 0, active: 0,
                colors: [[0, "#06080c"], [0.35, "#333842"], [0.6, "#d9713a"], [1, "#ffe7c4"]],
            },
        },
    },
    glsl: `
  const float $TURN = 6.2831853;

  /** How high the plate stands, in cells. Neighbors go together, and it is flat away from the focus. */
  float $height(vec2 center, float wide) {
    vec2 p = center * wide, from = p - centered($focus), hand = p - centered(uPointer.xy);
    float group = noise2(p * 1.9 + 3., $seed(1), $TURN * uPhase).x, own = random1(hashCell(hexagonId(center), $seed(2)));
    float rise = ramp(group, -.12, .34) * (.75 + .5 * own) + .12 * own;
    rise = rise * (.12 + .88 * exp(-1.5 * dot(from, from))) + $pointer * uPointer.z * exp(-dot(hand, hand) / .03);
    return $relief * rise;
  }

  /** Light that spreads from the focus, stronger on some sides: a front, and a long trail that fades. */
  float $front(vec2 p, float late) {
    vec2 from = p - centered($focus), hand = p - centered(uPointer.xy), stir = noise2(p * 1.25, $seed(3), $TURN * uPhase);
    float at = (length(from) + .8 * stir.x) / .95 - uPhase - late, part = 1. - (at - floor(at));
    float wave = ramp(part, 0., .07) * exp(-5. * part) * (1. - part) * ramp(stir.y, -.22, .3);
    return (1.7 * wave + .05) * exp(-1.7 * dot(from, from)) + $pointer * uPointer.z * exp(-dot(hand, hand) / .025);
  }

  /** How much a plate shines on its own. They wake up in groups, each one at its time. */
  float $lamp(vec2 center, float wide) {
    vec2 p = center * wide, from = p - centered($focus);
    vec3 dice = random3(hashCell(hexagonId(center), $seed(5)));
    float group = ramp(noise2(p * 1.7 + 8., $seed(6), $TURN * uPhase).x, -.3 + .1 * dice.y, .42) * exp(-1.4 * dot(from, from));
    float beat = .55 + .45 * sin($TURN * (uPhase * (1. + floor(2. * dice.y)) + dice.z));
    return $active > 0. ? ramp(group * (.45 + .9 * dice.x) * (.6 + .4 * beat), .75 - .72 * $active, 1.05 - .72 * $active) : 0.;
  }

  vec4 $background(vec2 uv) {
    float wide = $size * uPx, pixel = uTexel / wide, joint = .5 * $gap * uPx / wide;
    vec2 p = centered(uv), at = p / wide;
    vec4 cell = hexagon(at);
    vec3 border = hexagonBorder(cell.xy);
    float inside = border.x - joint, height = $height(cell.zw, wide), solid = edge(inside, pixel);
    if ($gap * uPx < uTexel) solid = 1. - (1. - solid) * $gap * uPx / uTexel;
    // The bottom of the joint is a bit below the lowest plate.
    float own = inside > 0. ? height : -.06;

    // Towards the sun, plate by plate.
    const vec3 sun = vec3(-.55, .62, .56);
    vec2 way = normalize(sun.xy), center = cell.zw;
    float climb = sun.z / length(sun.xy), enter = 0., dark = 0.;
    for (int k = 0; k < 6; k++) {
      // Where the ray leaves this plate, and by which side.
      float leave = 9.;
      vec2 next = vec2(0.);
      for (int side = 0; side < 3; side++) {
        vec2 toward = side == 0 ? vec2(1., 0.) : side == 1 ? vec2(.5, .8660254) : vec2(-.5, .8660254);
        float speed = dot(way, toward);
        if (speed < 0.) { speed = -speed; toward = -toward; }
        float t = (.5 - dot(at - center, toward)) / max(speed, 1e-4);
        if (t < leave) { leave = t; next = toward; }
      }
      if (k > 0 || inside <= 0.) {
        float above = $height(center, wide) - own - climb * enter, blur = .05 + .3 * enter;
        dark += ramp(above, 0., blur * climb) * clamp((leave - enter) / (.3 * blur + pixel), 0., 1.);
      }
      enter = leave;
      center += next;
    }

    dark = min(dark, 1.);

    // Each plate leans a little.
    vec3 dice = random3(hashCell(hexagonId(cell.zw), $seed(4)));
    vec2 lean = .28 * $relief * (dice.xy - .5);
    vec3 n = pieceNormal(lean, border.yz, inside, .05 * step(.001, $relief) + 1e-4);
    vec2 shine = pieceLight(n, sun, 24.);
    // The higher plates around it take some of the sky from it.
    float sky = 1.;
    for (int side = 0; side < 6; side++) {
      vec2 toward = vec2(cos($TURN * float(side) / 6.), sin($TURN * float(side) / 6.));
      float wall = max($height(cell.zw + toward, wide) - own, 0.), away = max(.5 - dot(cell.xy, toward), 0.);
      sky *= 1. - .5 * wall / (wall + .25) * exp(-away / (.05 + .25 * wall));
    }
    float lit = (.34 * sky + .9 * shine.x * (1. - .85 * dark)) * (.94 + .12 * dice.z);

    // The higher a plate is, the more it is in the sun.
    float tone = clamp(lit, 0., 1.) * (.35 + .3 * height);
    vec3 face = $colors(tone) + .12 * $relief * shine.y * (1. - dark) * $colors(.7);
    vec3 color = mix($colors(0.) * (.5 + .5 * sky) * (1. - .5 * dark), face, solid);

    // The plates that shine light the edge of their neighbors.
    float lamp = $lamp(cell.zw, wide), next = $lamp(cell.zw + border.yz, wide), rim = exp(-max(inside, 0.) / .05);
    color = mix(color, $colors(.62 + .38 * lamp * (1.1 - 1.6 * length(cell.xy))) * (.55 + .5 * shine.x), .95 * lamp * solid);
    color += $colors(.7) * .22 * next * rim * (1. - lamp);

    // The joint: a thread of light, and what it spills on the plates.
    float front = $wave * $front(p, 0.), answer = $wave * $front(cell.zw * wide, .02);
    float thread = line(border.x, max($gap, 1.) * .5 * uPx / wide, pixel);
    float spill = .3 * rim + .1 * exp(-max(inside, 0.) / .16);
    color = mix(color, $colors(clamp(.6 + .34 * front, 0., 1.)), 1. - exp(-3.2 * front * (thread + spill)));
    color = mix(color, $colors(.6), .22 * answer * solid);
    return vec4(color, 1.);
  }`,
});
