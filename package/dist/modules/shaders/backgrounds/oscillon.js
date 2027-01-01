import { count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * One closed curve that changes its shape and leaves its former places behind. Its height is sin(2s), so each
 * height has four places on the curve, and all of them are known at once: no segments and no memory. What it
 * leaves behind is a sheet of light: it has the same light between each thread and the next one, so where the
 * threads come together it folds and shines.
 */
export default defineBackground({
    label: "Oscillon",
    about: "A white-hot line draws a slow knot and leaves a woven sheet of deep blue light that shines in its folds.",
    family: "Line",
    version: 1,
    loop: 60,
    still: 42,
    controls: {
        place: point("Place", 70, 50),
        size: main(percent("Size", 88, 130, 40)),
        tilt: number("Tilt", { unit: "°", min: -90, max: 90, default: -24, step: 1 }),
        loops: main(count("Loops", 3, 1, 5)),
        trail: main(percent("Trail", 16, 30, 6)),
        threads: count("Threads", 36, 8, 48),
        width: number("Line width", { min: 0.6, max: 2, default: 1, unit: "px", step: 0.1 }),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#000000"], [0.5, "#1746ff"], [0.68, "#3f8dff"], [0.84, "#bfe0ff"], [1, "#ffffff"]]),
    },
    variants: {
        cobalt: { label: "Cobalt", tone: "dark", values: {} },
        copper: {
            label: "Copper",
            tone: "dark",
            values: {
                place: [69, 48], tilt: -68, loops: 2, size: 78, trail: 22,
                colors: [[0, "#000000"], [0.5, "#ff3208"], [0.68, "#ff7d2e"], [0.84, "#ffd9ac"], [1, "#ffffff"]],
            },
        },
        phosphor: {
            label: "Phosphor",
            tone: "dark",
            values: {
                place: [70, 50], tilt: 0, loops: 5, size: 84, trail: 9, threads: 26,
                colors: [[0, "#000000"], [0.5, "#12d048"], [0.68, "#63f56c"], [0.84, "#d2ffc6"], [1, "#ffffff"]],
            },
        },
        graphite: {
            label: "Graphite",
            tone: "dark",
            values: {
                place: [82, 44], tilt: -50, loops: 1, size: 120, trail: 30, threads: 44,
                colors: [[0, "#000000"], [0.5, "#5c6474"], [0.68, "#98a0ae"], [0.84, "#e2e5ea"], [1, "#ffffff"]],
            },
        },
    },
    glsl: `
  vec4 $background(vec2 uv) {
    // On a phone it is larger, and leaves the picture at one side.
    float size = .5 * $size * pow(uFrame.y, .35), turn = 6.2831853 * uPhase;
    float c = cos($tilt), s = sin($tilt);
    vec2 here = centered(uv), hand = here - centered(uPointer.xy);
    // The pointer opens the weave around it.
    here -= .5 * $pointer * uPointer.z * exp(-dot(hand, hand) / .05) * hand;
    vec2 p = mat2(c, s, -s, c) * (here - centered($place)) / size;
    // The sheet where it is drawn is not flat: that bends the straight limits of the curve.
    vec2 q = vec2(p.x + .16 * sin(1.7 * p.y + .6), p.y + .22 * sin(1.5 * p.x) - .12 * p.x * p.x);
    float over = max(abs(q.y) - 1., 0.);
    // Out of the sheet the light ends sooner, so that a tip does not leave a loose glint.
    over *= 1. + 40. * over;
    float rim = ramp(over, .34, 0.) * ramp(abs(q.x), 1.7, 1.15);
    vec3 ground = $colors(0.);
    if (rim <= 0.) return vec4(ground, 1.);

    float k = asin(clamp(q.y, -1., 1.));
    vec4 at = .5 * vec4(k, 3.14159265 - k, k + 6.2831853, 9.42477796 - k);
    vec4 sine = sin(at), cosine = cos(at), sines = .78 * sin($loops * at), cosines = .78 * cos($loops * at);
    vec4 up = abs(2. * cos(2. * at)), run = pow(.5 + .5 * cos(at - turn), vec4(3.));
    // As many threads in a loop as leave these ones in the trail. A whole number, so that it closes.
    float steps = round($threads / $trail), now = uPhase * steps, base = floor(now), light = 0., sheet = 0., before = 0.;
    float thin = max(.62 * $width * uPx, .55 * uTexel);
    vec4 last = vec4(0.);
    // Another seed is another moment between both waves, and 0 leaves them as they are written here.
    float apart = 6.2831853 * (random1($seed(1)) - random1(hash(uvec2(0, 1))));
    for (float i = -1.; i < $threads; i++) {
      bool first = i < 0.;
      float when = first ? now : base - i, age = (now - when) / $threads, angle = 6.2831853 * when / steps;
      vec2 a = vec2(cos(angle), sin(angle)), b = .34 * vec2(cos(2. * angle + apart), -sin(2. * angle + apart));
      vec4 large = sines * a.x + cosines * a.y, low = sine * b.x + cosine * b.y;
      vec4 slope = $loops * (cosines * a.x - sines * a.y) + cosine * b.x - sine * b.y;
      vec4 bend = -$loops * $loops * large - low, away = q.x - large - low, far = abs(away);
      vec4 slant = slope * slope, rise = up + 2. * far / (abs(slope) + .05);
      rise *= rise;
      vec4 square = far * far;
      // Where the curve turns back before it gets here, what it lacks counts too.
      vec4 lack = step(away * bend, vec4(0.)) * min(far, .5 * abs(bend) * square / (slant + 1e-4));
      vec4 to = sqrt(square * rise / (rise + slant) + lack * lack), d = to + over;
      to *= sign(away);
      // The strip of the sheet between this thread and the one before.
      vec4 reach = 2.2 * abs(to - last) + .012 + 1.5 * uTexel / size, off = (abs(.5 * (to + last)) + over) / reach;
      // Most of the threads and strips are far from here.
      if (first || any(lessThan(d * size, vec4(3. * thin))) || any(lessThan(off, vec4(1.)))) {
        // The light goes along the line, which is wider and hotter where it is.
        vec4 heat = clamp(1.6 * inversesqrt(up * up + slant), .5, 2.2);
        vec4 wide = $width * uPx * (first ? 1. + 2.2 * run : vec4(.62)), drawn = max(wide, .55 * uTexel);
        vec4 line = d * size / drawn;
        line = max(1. - .125 * line * line, 0.);
        line *= line;
        line *= line * wide / drawn;
        if (first) {
          vec4 halo = (d + .3 * square) * size / wide;
          halo = 1. / (1. + .014 * halo * halo);
          light += 1.6 * dot(line + .1 * halo * halo, heat * (.5 + 5. * run));
        } else {
          light += .7 * dot(line, heat * (.55 + .9 * run)) * (1. - age) * sqrt(1. - age) * min(50. * age, 1.);
          off = max(1. - off * off, 0.);
          float old = 1. - .5 * (age + before);
          sheet += dot(off * off * off / reach, .55 + .9 * run) * (age - before) * old * old;
        }
      }
      last = to;
      before = age;
    }
    // A narrow sheet has the same light in less room.
    light = (light + .9 * sqrt($trail) * sheet) * rim;
    float strong = light * light;
    return vec4(ground + (1. - ground) * $colors(.5 + .5 * strong / (strong + 6.)) * (1. - exp(-light)), 1.);
  }`,
});
