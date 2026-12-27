import { choice, cycles, defineBackground, main, palette, percent, point } from "../../engine/contract.ts";

interface Place {
  /** How wide the lens is, where the eye is across the place, and what turns the look. `walked` is how far it has gone. */
  lens: string;
  eye: string;
  turn?: string;
  /**
   * `$trace`: which way the surface looks that a way meets, and how far it is. Without a side, it is the open air.
   * `from` is a distance before which there is nothing.
   */
  solid: string;
  /**
   * The light that goes from wall to wall, for a place that has a map of it. `$from` and `$unfold`: from a texel to a way that meets
   * the wall there, and back. `$sky`, `$direct` and `$base`: the light of the air, what falls straight on a wall, and its plain color.
   */
  light?: string;
  /** What the last number of the map keeps. */
  kept?: string;
  /** `$seen`: what the eye gets from a place, `far` away and with a pixel of that size along the walk and across it. */
  skin: string;
  /** The picture out of the `light`. */
  tone: string;
}

/** The map of a place where all of the wall is seen from its middle line. */
const around = (middle: string) => `
  void $from(vec2 uv, out vec3 o, out vec3 d) {
    float turn = (uv.x - .5) * 6.2831853;
    o = vec3(0., ${middle}, uv.y * $bay);
    d = vec3(sin(turn), cos(turn), 0.);
  }
  vec2 $unfold(vec3 p) { return vec2(atan(p.x, p.y - ${middle}) / 6.2831853 + .5, p.z / $bay); }`;

/** The first color is the floor, and the second the walls. */
const BASE = "vec3 $base(vec3 p, vec3 n) { return n.y > .9 && p.y < .01 ? $colors(0.) : $colors(.35); }";

const SIDES = `
  /** How far a way that bends goes before the right wall and the left one. */
  vec2 $sides(float from, float way, float bend) {
    vec2 side = vec2(1., -1.), room = 2. * (1. - side * from), r = way * way + bend * side * room;
    return mix(room / max(side * way + sqrt(max(r, 0.)), 1e-5), vec2(1e4), lessThan(r, vec2(0.)));
  }`;

const LEAVE = `
  /** How far a way goes before it leaves a circle, and never more than \`most\`. */
  float $leave(vec2 q, vec2 d, float bend, float wide, float most) {
    float a = max(dot(d, d), 1e-9), b = dot(q, d), low = 0., high = most, top = -d.x / bend;
    // Where the bend turns it back it is the farthest from the middle, and may already be out.
    for (int i = 0; i < $upTo(bend == 0. ? 0. : 4.); i++) {
      vec2 p = q + top * vec2(d.x + .5 * bend * top, d.y), v = vec2(d.x + bend * top, d.y);
      if (i == 3 && top > 0. && top < most && length(p) > wide) high = top;
      top -= dot(p, v) / min(dot(v, v) + bend * p.x, -1e-3);
    }
    float t = min((sqrt(max(b * b - a * (dot(q, q) - wide * wide), 0.)) - b) / a, high);
    for (int i = 0; i < $upTo(bend == 0. ? 0. : 9.); i++) {
      vec2 p = q + t * vec2(d.x + .5 * bend * t, d.y);
      float r = length(p);
      if (r > wide) high = t; else low = t;
      t -= (r - wide) * r / dot(p, vec2(d.x + bend * t, d.y));
      if (t < low || t > high) t = .5 * (low + high);
    }
    return t;
  }`;

const PLACES = {
  passage: {
    lens: ".8",
    eye: "vec3(-.35, 1.05, walked - .2 * $bay)",
    tone: "1. - exp(-.9 * light)",
    solid: `${SIDES}
  const float $H = 2.6, $T = .4, $CUT = .32;
  vec4 $trace(vec3 o, vec3 d, float bend, float from) {
    vec2 side = $sides(o.x, d.x, bend * d.z * d.z);
    vec4 hit = side.x < side.y ? vec4(-1., 0., 0., side.x) : vec4(1., 0., 0., side.y);
    if (d.y < 0. && -o.y / d.y < hit.w) hit = vec4(0., 1., 0., -o.y / d.y);
    float top = d.y > 0. ? max($H - o.y, 0.) / d.y : 1e4;
    if (top < hit.w) {
      float z = o.z + d.z * top, middle = round(z / $bay) * $bay;
      if (abs(z - middle) > $CUT) return vec4(0., -1., 0., top);
      float way = d.z < 0. ? -1. : 1., wall = (middle + way * $CUT - o.z) / (abs(d.z) < 1e-5 ? 1e-5 * way : d.z), open = ($H + $T - o.y) / d.y;
      if (min(wall, open) < hit.w) hit = wall < open ? vec4(0., 0., -way, wall) : vec4(0., 0., 0., open);
    }
    return hit;
  }`,
    light: `${around("1.3")}${BASE}
  // Seen from the sun, the thickness of the roof leaves less of each cut: half of its width, and its middle.
  const float $HALF = .236, $MIDDLE = -.084;
  const vec3 $SUN = vec3(-.62, 1., .42);
  vec3 $sky(vec3 d) { return 3. * $colors(.7); }
  vec3 $direct(vec3 p, vec3 n, float blur) {
    float up = $H - p.y, z = p.z + up * $SUN.z, b = blur + .012 + .035 * max(up, 0.);
    return 9. * $colors(1.) * max(dot(n, normalize($SUN)), 0.)
      * sunStrip(z - round(z / $bay) * $bay - $MIDDLE, $HALF, b) * sunEdge(p.x + (up + $T) * $SUN.x + 1., b);
  }
  float $deep(vec3 p) { return (p.y - $H) / $T; }`,
    skin: `
  /** What a polished floor sends back. It is less clear the farther it comes from: the cuts and the sun, by formula, wider each time. */
  vec3 $mirror(vec3 p, vec3 way, float bend, float rough) {
    vec2 side = $sides(p.x, way.x, bend * way.z * way.z);
    float wall = min(min(side.x, side.y), 40.), top = min($H / max(way.y, 1e-3), 40.);
    vec3 n = vec3(side.x < side.y ? -1. : 1., 0., 0.), q = $at(p, way, bend, wall), c = $at(p, way, bend, top);
    q.y = min(q.y, $H - .01);
    vec3 light = $colors(.35) * ($around(q) + $direct(q, n, .02 + rough * wall / max(abs(way.x), .16)));
    float cut = sunStrip(c.z - round(c.z / $bay) * $bay, $CUT, .05 + 2. * rough * top);
    vec3 over = mix($colors(.35) * $around(vec3(c.x, $H - .01, c.z)), .6 * $sky(way), cut);
    return mix(light, over, sunEdge(wall - top, .1 + 2. * rough * wall)) * exp(-.1 * min(wall, top));
  }
  vec3 $air(vec3 o, vec3 d, float bend, float far) {
    // The light in the dust. Each stretch of the way goes through a comb of beams, and what it takes of them is exact.
    float sum = 0., last = min(far, 16.);
    for (int i = 0; i < $upTo(16.); i++) {
      float a = last * float(i * i) / 256., b = last * float((i + 1) * (i + 1)) / 256., t = .5 * (a + b);
      vec3 p = $at(o, d, bend, t);
      float at = p.z + ($H - p.y) * $SUN.z - $MIDDLE + $HALF, long_ = max((b - a) * abs(d.z - d.y * $SUN.z), .06);
      sum += (b - a) * exp(-.12 * t) * sunSlats(at / $bay, 2. * $HALF / $bay, long_ / $bay) * sunEdge(p.x + ($H + $T - p.y) * $SUN.x + 1., .25);
    }
    return .8 * $haze * sum * $colors(1.);
  }
  vec3 $seen(vec3 p, vec3 way, vec3 n, float bend, float far, vec2 pixel) {
    if (n == vec3(0.)) return $sky(way);
    bool ground_ = n.y > .5;
    vec2 q = vec2(p.z / $bay, abs(n.y) > .5 ? p.x + 1. : p.y);
    vec3 light = $around(p) + $direct(p, n, pixel.x);
    // Poured between boards, three in each bay. Each one is another day of work: its own tone, clouds and marks.
    vec2 board = q * vec2(3., 1.1538), cell = floor(board), in_ = (board - cell - .5) * vec2($bay / 3., .8667), id = vec2(mod(cell.x, 3. * $laps()), cell.y + 7. * n.x);
    vec3 own = ground_ ? vec3(0.) : random3(hashCell(id, $seed(3)));
    vec2 cloud = $cloud(q + 9. * own.xy, ground_ ? vec2(2., 1.3) : vec2(3., 1.4), 5, .62, ground_ ? $seed(5) : $seed(1), pixel);
    vec2 stain = $cloud(q, ground_ ? vec2(5., 2.) : vec2(46., .35), ground_ ? 5 : 3, .7, $seed(6), pixel);
    if (ground_) {
      float dull = ramp(cloud.x, -.12, .22), joint = line(p.z - round(p.z / $bay - .5) * $bay - .5 * $bay, .008, pixel.x);
      way = reflect(way, normalize(vec3(.004 * stain.y, 1., .006 * stain.x)));
      way.y = abs(way.y);
      return $colors(0.) * (1. + .5 * stain.x - .15 * dull) * (1. - .5 * joint) * light
        + (.05 + .5 * pow(1. - way.y, 5.)) * (1. - .6 * dull) * $mirror(p, way, bend, mix(.03, .14, dull));
    }
    // The sun that the floor sends back.
    light += .05 * $direct(vec3(p.x, -p.y, p.z), vec3(n.x, -n.y, n.z), .16);
    float tone = 1. + .55 * cloud.x + .26 * (own.x - .5) - .16 * ramp(own.y, .75, .95);
    // Bubbles of air that were caught against the board.
    tone *= 1. - .35 * ramp($cloud(q, vec2(60., 28.), 2, .7, $seed(4), pixel).x, .3, .46);
    // Water came in by the cuts for years: it runs down from their edges.
    float edge_ = abs(p.z - round(q.x) * $bay) - $CUT;
    tone *= 1. - .6 * ramp(stain.x + .3 * own.z - .2 * ($H - p.y), .0, .35) * exp(-18. * edge_ * edge_) * abs(n.x);
    vec2 away = vec2($bay / 6., .4333) - abs(in_);
    tone *= (1. - .55 * line(away.x, .007, pixel.x)) * (1. - .55 * line(away.y, .007, pixel.y));
    // The hole of a bolt is a small cup, dark on the side of the light. Some were filled, and some never were there.
    vec2 bolt = in_ - sign(in_) * vec2($bay / 6. - .2, .2333);
    vec2 which = random2(hashCell(2. * id + step(0., in_), $seed(8)));
    float cup = ramp(length(bolt / (.015 + .4 * max(pixel, vec2(.004)))), 1.25, .8);
    tone *= 1. - cup * step(which.y, .92) * (which.x > .72 ? -.12 : .6 + .3 * clamp(bolt.y / .015, -1., 1.)) * min(.02 / pixel.x, 1.);
    return $colors(.35) * tone * light;
  }
  vec3 $end() { return 1.3 * $colors(.7); }`,
  },
  arcade: {
    lens: ".8",
    eye: "vec3(.1, 1.15, walked + .3 * $bay)",
    tone: "light / (light + .13)",
    solid: `${SIDES}${LEAVE}
  const float $SPRING = 1.75, $T = .36, $OPEN = .62, $RISE = 1.05;
  /** How far a place is from the edge of an arch, less than 0 inside. */
  float $inside(vec2 q, float wide, float tall) { return length(vec2(q.x, max(q.y - tall, 0.))) - wide; }
  /** Where a way leaves an arch: which way its side looks, and how far that is. */
  vec3 $arch(vec2 o, vec2 d, float bend, float wide, float tall) {
    vec2 side = $sides(o.x / wide, d.x / wide, bend / wide);
    float t = min(side.x, side.y);
    if (o.y + d.y * t < tall) return vec3(side.x < side.y ? -1. : 1., 0., t);
    // Only from where the vault begins.
    o.y -= tall;
    float s = d.y > 0. ? max(-o.y / d.y, 0.) : 0.;
    o += s * vec2(d.x + .5 * bend * s, d.y);
    d.x += bend * s;
    t = $leave(o, d, bend, wide, 60.);
    return vec3(-normalize(o + t * vec2(d.x + .5 * bend * t, d.y)), s + t);
  }
  vec4 $trace(vec3 o, vec3 d, float bend, float from) {
    vec4 hit = vec4(0.);
    // The gallery, and then the thickness of an opening.
    for (int i = 0; i < $upTo(2.); i++) {
      bool hall = i == 0;
      vec3 a = $arch(hall ? o.xy : o.zy, hall ? d.xy : d.zy, hall ? bend * d.z * d.z : 0., hall ? 1. : $OPEN, hall ? $SPRING : $RISE);
      float under = d.y < 0. ? -o.y / d.y : 1e4, open = hall ? 1e4 : $T / max(-d.x, 1e-4);
      a.z = max(a.z, 0.);
      float near = min(a.z, min(under, open));
      hit.w += near;
      if (near == under) return vec4(0., 1., 0., hit.w);
      if (near == open) return vec4(0., 0., 0., hit.w);
      hit.xyz = hall ? vec3(a.xy, 0.) : vec3(0., a.yx);
      o = $at(o, d, bend, near);
      o.z -= round(o.z / $bay) * $bay;
      d.x += bend * near * d.z * d.z;
      if (a.x < 1. || $inside(o.zy, $OPEN, $RISE) > 0.) break;
    }
    return hit;
  }`,
    light: `${around("1.35")}${BASE}
  const vec3 $SUN = vec3(-1., .5, .42);
  /** Clear air over a sea with haze: the line between them is almost lost. */
  vec3 $sky(vec3 d) {
    vec3 air = $colors(.7), pale = 1.3 * mix(air, $colors(1.), .5);
    return d.y > 0. ? mix(air, pale, exp(-2.5 * d.y)) : mix(.6 * air * air, pale, .7 * exp(20. * d.y));
  }
  vec3 $direct(vec3 p, vec3 n, float blur) {
    float far = max(p.x + 1., 0.), b = blur + .01 + .03 * far;
    vec2 q = p.zy + far * $SUN.zy, thick = $T * $SUN.zy;
    if (p.x < -1.) thick *= clamp((p.x + 1. + $T) / $T, 0., 1.);
    q.x -= round((q.x + .5 * thick.x) / $bay) * $bay;
    return 2.4 * $colors(1.) * max(dot(n, normalize($SUN)), 0.)
      * sunEdge(-$inside(q, $OPEN, $RISE), b) * sunEdge(-$inside(q + thick, $OPEN, $RISE), b);
  }
  float $deep(vec3 p) { return (-1. - p.x) / $T; }`,
    skin: `
  vec3 $mirror(vec3 p, vec3 way, float bend, float rough) {
    vec3 a = $arch(p.xy, way.xy, bend * way.z * way.z, 1., $SPRING), q = $at(p, way, bend, a.z);
    float open = sunEdge(-$inside(vec2(q.z - round(q.z / $bay) * $bay, q.y), $OPEN, $RISE), .03 + rough * a.z) * step(1., a.x);
    return mix($colors(.35) * ($around(q) + $direct(q, vec3(a.xy, 0.), .02 + rough * a.z)), $sky(way), open);
  }
  vec3 $seen(vec3 p, vec3 way, vec3 n, float bend, float far, vec2 pixel) {
    if (n == vec3(0.)) {
      vec3 light = $sky(way);
      // The sea, far below: ripples that run along the coast, and a glint on them that turns to haze where they are finer than a pixel.
      float low = max(-way.y, 1e-4), fine = detailFade(15. * uTexel / (low * low));
      $stir = 62.831853 * uPhase;
      vec2 ripple = $cloud(way.xz / low, vec2(13., 15.), 2, .6, $seed(8), vec2(uTexel / (low * low)));
      return light + $colors(1.) * step(way.y, 0.) * (.15 * fine * ripple.y + exp(-5. * low) * mix(.1, ramp(ripple.x, .13, .36), fine));
    }
    // Slabs of limestone, laid square, and whitewash over old plaster: flat to the hand and not to the sun.
    bool slabs = n.y > .5 && p.y < .01;
    vec2 q = vec2(p.z / $bay, slabs ? p.x + 1. : atan(p.x, p.y - 1.2) * 1.3 + 9.), slab = q * vec2(3., 1.5), cell = floor(slab);
    vec3 own = slabs ? random3(hashCell(vec2(mod(cell.x, 3. * $laps()), cell.y), $seed(3))) : vec3(0.);
    vec2 vein = $cloud(q + 9. * own.xy, vec2(4., 3.), 7, .62, $seed(1), pixel);
    // Many coats of lime have rounded the edge of each arch, here more and there less.
    vec2 hole = vec2(p.z - round(p.z / $bay) * $bay, p.y);
    bool thick = p.x < -1.001;
    float past = thick ? -1. - p.x : n.x > .5 ? $inside(hole, $OPEN, $RISE) : 1., soft_ = 1. - clamp(past / (.045 + .05 * vein.y), 0., 1.);
    soft_ *= soft_;
    if (!slabs) n = normalize(n + soft_ * (thick ? vec3(1., 0., 0.) : -vec3(0., normalize(vec2(max(hole.y - $RISE, 0.), hole.x)))) + .12 * vec3(0., vein));
    vec3 light = $around(p) * (1. + .35 * soft_) + $direct(p, n, slabs ? pixel.x : pixel.y);
    if (!slabs) return $colors(.35) * (1. + .12 * vein.x) * light;
    // Three slabs across. Only the two joints between them catch the eye.
    float joint = (.5 - abs(slab.x - cell.x - .5)) * $bay / 3.;
    float seam = max(line(joint, .008, pixel.x), line(abs(p.x) - 1. / 3., .008, pixel.y));
    way = reflect(way, normalize(vec3(.012 * (own.x - .5), 1., .012 * (own.y - .5))));
    way.y = abs(way.y);
    return $colors(0.) * (1. + .4 * (own.z - .5) + .8 * vein.x) * (1. - .75 * seam) * light
      + (.04 + .5 * pow(1. - way.y, 5.)) * (1. - seam) * $mirror(p, way, bend, .05 + .1 * max(vein.y, 0.));
  }
  vec3 $end() { return 1.3 * $colors(.7); }`,
  },
  stairs: {
    lens: ".75",
    eye: "vec3(-.5, -.35, walked + .285 * $bay)",
    tone: "1. - exp(-light)",
    solid: `${LEAVE}
  const float $OUT = 2.2, $N = 20., $WALL = .42, $RAIL = .455, $LOW = .055, $FAR = 15.;
  float $turned(vec3 p) { return p.z / $bay - atan(p.y, p.x) / 6.2831853; }
  /** Where a way meets a flat band that climbs with the stair, between two distances. */
  float $band(vec3 o, vec3 d, float bend, float a, float b, float level) {
    float u = $turned($at(o, d, bend, a)) - level, more = $turned($at(o, d, bend, b)) - level - u;
    more -= round(more);
    float next = floor(u) + 1. - u;
    return more > next ? mix(a, b, next / more) : 1e4;
  }
  vec4 $trace(vec3 o, vec3 d, float bend, float from) {
    float t = 0., cell = 0.;
    for (int i = 0; i < $upTo(50.); i++) {
      vec3 p = $at(o, d, bend, t);
      vec2 way = vec2(d.x + bend * t, d.y);
      float r = length(p.xy);
      if (r > $OUT) return vec4(-p.xy / r, 0., t);
      if (r < 1.) {
        // Across the well: the handrail, the wall under it, or the gap over it.
        float a = t + (r < .965 ? $leave(p.xy, way, bend, .965, 20.) : 0.), b = t + $leave(p.xy, way, bend, 1., 20.), rail = $band(o, d, bend, a, b, $RAIL);
        if (min(b, rail) > $FAR) return vec4(0., 0., 0., $FAR);
        p = $at(o, d, bend, b);
        if (rail < b) { float v = 3.1415927 * (rail - a) / (b - a); return vec4(-p.xy * cos(v), -sin(v), rail); }
        if (fract($turned(p) + $LOW) < $WALL + $LOW) return vec4(-p.xy, 0., b);
        t = b + 1e-3;
        cell = floor(atan(p.y, p.x) / 6.2831853 * $N);
        rail = $band(o, d, bend, b, b + $leave(p.xy, vec2(d.x + bend * b, d.y), bend, 1.07, 2.), 1. - $LOW);
        if (rail < 1e4) return vec4(0., 0., -1., rail);
        continue;
      }
      // Between two flights, from one step to the next.
      float up = (ceil(p.z / $bay - cell / $N) + cell / $N) * $bay - p.z, wall = $leave(p.xy, way, bend, $OUT, 20.) + 1e-3, side = 1e4, on = 0.;
      vec2 e = vec2(0.);
      for (int k = 0; k < $upTo(2.); k++) {
        float turn = (cell + float(k)) * 6.2831853 / $N, part = float(2 * k - 1);
        vec2 out_ = part * vec2(-sin(turn), cos(turn));
        float a = dot(p.xy, out_), b = dot(way, out_), root = b * b - 2. * bend * out_.x * a, c = b + sqrt(max(root, 0.));
        if (root > 0. && c > 1e-5 && -2. * a / c < side) { side = max(-2. * a / c, 0.); on = part; e = out_; }
      }
      float next = min(up, min(side, wall));
      t += next;
      if (next == up) return vec4(0., 0., -1., t);
      if (next == side) { if (on < 0. && up - next < $bay / $N) return vec4(-e, 0., t); cell += on; }
    }
    return vec4(0., 0., 0., t);
  }`,
    skin: `
  const float $WINDOW = 1.45;
  vec3 $seen(vec3 p, vec3 way, vec3 n, float bend, float far, vec2 pixel) {
    float r = length(p.xy), angle = atan(p.y, p.x), size = pixel.y, day = 1. - exp(-.17 * far), light;
    vec3 stone = $colors(.35), hue = mix(1.1 * $colors(.7), 3.2 * $colors(1.), day * day);
    if (n == vec3(0.)) {
      // The rose of glass at the top of the stair.
      float spoke = abs(fract(angle * 1.9098593) - .5) / 1.9098593 * r;
      float iron = max(line(spoke, .035, size), max(line(r - .5, .035, size), line(r - .9, .08, size)));
      return mix(2.4 * mix($colors(.7), $colors(1.), .75), .5 * $colors(1.), iron);
    }
    // The day comes in by a tall window of each turn, a little under the step that it lights.
    vec2 from = $OUT * vec2(cos($WINDOW), sin($WINDOW));
    vec3 to = vec3(from - p.xy, -.55);
    float near = dot(to, to), facing = max(dot(n, to), 0.) / sqrt(near), wash = 3. / (1.2 + near);
    if (r > $OUT - .01) light = .5 + 1.6 * exp(-2.5 * (angle - $WINDOW) * (angle - $WINDOW));
    else if (n.z < -.9 && r > 1.07) {
      // Under a step: what hangs before it keeps the light away.
      float in_ = angle / 6.2831853 * $N, part = (in_ - floor(in_)) * 6.2831853 / $N * r, aside = dot(to.xy, vec2(-p.y, p.x) / r);
      float cast_ = sunEdge(part - $bay / $N * max(-aside, 0.) / .55, .02 + size);
      light = (.22 + .3 * ramp(r, 1., $OUT)) * mix(.4, 1., ramp(part, 0., .16)) + 1.5 * wash * facing * cast_;
    }
    else if (n.z == 0. && r > 1.07) light = .2 + 1.6 * wash * facing;
    else if (n.z == 0.) {
      float u = $turned(p);
      u -= floor(u + $LOW);
      light = (.24 + .5 * facing * wash) * mix(.6, 1., ramp(u, -$LOW, $WALL));
      // The sun goes over the wall across the well and under the flight over it, whose steps it draws here.
      vec3 sun = vec3(cos($WINDOW), sin($WINDOW), .42);
      float s = max(-2. * dot(p.xy, sun.xy), 0.), blur = .012 + pixel.x;
      vec3 a = p + s * sun, b = p + (s + .8) * sun;
      float over = $turned(a), under = b.z / $bay - floor(atan(b.y, b.x) / 6.2831853 * $N) / $N;
      over -= floor(over);
      under -= floor(under);
      float open = sunEdge((over - $WALL) * $bay, blur) * sunEdge((under - .1) * $bay, blur) * sunEdge((1. - under) * $bay, blur) * (1. - sunStrip((over - $RAIL) * $bay, .02, blur));
      float gap = atan(b.y, b.x) - $WINDOW;
      light += 1.5 * open * sunEdge(.5 - abs(gap - 6.2831853 * round(gap / 6.2831853)), .03) * s * .5;
      vec2 grain = $cloud(vec2(angle * .15915494 + p.z / $bay, u), vec2(60., 14.), 4, .8, $seed(1), pixel.yx);
      light *= 1. + .1 * grain.x;
    }
    else {
      // The round handrail and the trim under the steps share the same wood.
      stone = $colors(0.);
      vec3 seen = reflect(way, n);
      light = 1. + 3. * facing * wash;
      // The blue wall reflects a little light onto the nearest wood.
      return mix(vec3(luma(hue)), hue, .5) * (stone * light + .9 * pow(max(dot(seen, normalize(to)), 0.), 6.))
        + .12 * $colors(.7) * ramp(far, .95, .35);
    }
    return stone * light * hue;
  }
  vec3 $end() { return 1.6 * $colors(1.); }`,
  },
  canyon: {
    lens: "mix(.55, .8, ramp(uFrame.y, 1., 1.6))",
    eye: "vec3($path(1.1, walked), 1.1, walked)",
    turn: "($path(1.1, walked + 2.5) - eye.x) / 2.5",
    tone: "1. - exp(-.9 * light)",
    solid: `
  const float $H = 4.;
  /** The water dug a way that swings from side to side, more or less at each height. */
  float $path(float y, float z) {
    float a = 6.2831853 * z / $bay + 2.83;
    return min(.25 * $bay, 1.) * (.62 * sin(a + .5 * y) + .3 * sin(2. * a - 1.1 * y + 1.) + .13 * sin(3. * a + 2.3 * y + .7 * sin(1.7 * y + a)));
  }
  float $gap(vec3 p) {
    float a = 6.2831853 * p.z / $bay + 2.83;
    float wide = .6 - .07 * p.y + .17 * sin(2. * a + 1.9 * p.y + 2.) + .1 * sin(3. * a - 3.3 * p.y) + .05 * sin(5. * a + 5.7 * p.y);
    return abs(p.x - $path(p.y, p.z)) - wide;
  }
  vec4 $trace(vec3 o, vec3 d, float bend, float from) {
    float fast = length(d), t = max(from, .004 / fast), before = t, last = d.y < 0. ? -o.y / d.y : ($H - o.y) / max(d.y, 1e-4), step_ = 0.;
    // It goes on until it is inside of the wall, and then nearer and nearer to its face.
    for (int i = 0; i < $upTo(70.); i++) {
      float gap = $gap($at(o, d, bend, t));
      if (step_ > 0.) {
        step_ *= .5;
        if (step_ * fast < 1e-4 * (1. + t)) break;
        if (gap > 0.) t -= step_; else { before = t; t += step_; }
      } else if (gap > 0.) { step_ = .5 * (t - before); t -= step_; }
      else if (t >= last) return vec4(0., d.y < 0. ? 1. : 0., 0., last);
      else { before = t; t = min(t + max(-.5 * gap, .01 * (1. + t)) / fast, last); }
    }
    vec3 p = $at(o, d, bend, before), n = vec3(0.);
    for (int i = 0; i < $upTo(4.); i++) {
      vec3 e = vec3(i == 0 || i == 3, i == 1 || i == 3, i == 2 || i == 3) * 2. - 1.;
      n -= e * $gap(p + .004 * e);
    }
    return vec4(normalize(n), before);
  }`,
    light: `${BASE}
  const vec3 $SUN = vec3(-.5, 1., .3);
  void $from(vec2 uv, out vec3 o, out vec3 d) {
    float y = max(fract(2. * uv.x), .02) * $H, z = uv.y * $bay;
    o = vec3($path(y, z), y, z);
    d = vec3(uv.x < .5 ? -1. : 1., 0., 0.);
  }
  vec2 $unfold(vec3 p) { return vec2(clamp(p.y / $H, .02, .98) * .5 + (p.x < $path(p.y, p.z) ? 0. : .5), p.z / $bay); }
  vec3 $sky(vec3 d) { return 5. * $colors(.7); }
  float $deep(vec3 p) { return 0.; }
  /** How much of the sun gets there. */
  float $open(vec3 p) {
    float open = 1.;
    for (int i = 1; i < $upTo(24.); i++) {
      float up = ($H - p.y) * pow(float(i) / 24., 1.5);
      open = min(open, .5 - $gap(p + up * $SUN) / (.12 * up + .02));
    }
    return clamp(open, 0., 1.);
  }
  /** For the light that bounces the shadow of the map is enough, and the eye sees its edge. */
  vec3 $direct(vec3 p, vec3 n, float blur) {
    float facing = dot(n, normalize($SUN));
    if (facing <= 0.) return vec3(0.);
    return 16. * $colors(1.) * facing * (blur > 0. ? textureLod($light, fract($unfold(p)), 0.).a : $open(p));
  }`,
    kept: "$open(p)",
    skin: `
  vec3 $seen(vec3 p, vec3 way, vec3 n, float bend, float far, vec2 pixel) {
    if (n == vec3(0.)) return $sky(way);
    bool sand = n.y > .97 && p.y < .01;
    float a = 6.2831853 * p.z / $bay, aside = p.x - $path(p.y, p.z);
    // The sand has the light of both walls.
    vec3 other = vec3(sand ? .1 - aside : 0., 0., 0.), light = mix($around(p + other - (sand ? vec3(.2, 0., 0.) : other)), $around(p + other), ramp(aside, -.6, .6));
    // The lens looks at what is some meters away: the wall next to it is a little out of focus.
    pixel += .0025 * max(1. - .4 * far, 0.);
    vec2 q = vec2(p.z / $bay, sand ? p.x : p.y), drift = $cloud(q, sand ? vec2(28., 5.) : vec2(4., 1.3), sand ? 7 : 4, sand ? .85 : .6, $seed(1), pixel);
    vec3 sun = $direct(p, sand ? normalize(n + .5 * vec3(drift, 0.).xzy) : n, 0.);
    // Focus shifts from the layers to the sand as the walls close in.
    float focus = ramp(cos(6.2831853 * (p.z - far) / $bay - .4), .9, .2);
    vec2 grit = $cloud(q, sand ? vec2(round(42. * $bay), 95.) : vec2(300., 44.), 3, .9, $seed(4), pixel);
    if (sand) return $colors(0.) * (1. + .7 * drift.x + .95 * focus * grit.y) * (3. * light + sun);
    // Sand that the wind laid in beds. Each one has its thickness, its tilt and how hard it is.
    float bed = 2.6 * (p.y + .16 * sin(4.3 * p.y) + .1 * p.x + .12 * sin(a + 1.) + .14 * drift.x), cell = floor(bed), in_ = bed - cell;
    vec3 own = random3(hashCell(vec2(cell, 0.), $seed(2)));
    float thin = (in_ + (own.x - .5) * 1.4 * sin(a + 6.28 * own.y)) * mix(7., 22., own.z), leaf = floor(thin), at = thin - leaf;
    vec3 one = random3(hashCell(vec2(leaf, cell), $seed(3)));
    // Each one is worn away in some places and stands out in others.
    // In the narrow bend the nearest layers blend together in the foreground.
    float relief = 1. - .86 * ramp(-sin(6.2831853 * (p.z - far) / $bay), 0., .65) * ramp(far, 2.3, .4);
    float worn = ramp(drift.y, -.22, .26), fine = detailFade(pixel.y * 2.6 * mix(7., 22., own.z)) * (.15 + worn) * relief;
    // A hard one stands out: light on its upper edge and shade under it.
    float ledge = fine * (one.x - .5) * (exp(-9. * at) - exp(-9. * (1. - at))) + 1.2 * relief * (.3 + worn) * (own.z - .5) * (exp(-16. * in_) - exp(-16. * (1. - in_)));
    // The sun falls on the wall as a whole: were each leaf to turn on its own, the edge of the light would have teeth.
    light += sun * (1. + .7 * ledge);
    vec3 stone = $colors(.35) * (mix(1., .86 + .28 * own.y, relief) + .22 * fine * (one.y - .5) + .3 * grit.x) * (1. + .4 * ledge);
    // The near wall is in the shade and only has the blue of the sky.
    float warm = (1. - exp(-.4 * far)) * (aside > 0. ? .75 : 1.);
    // The sand lights the foot of the walls.
    light *= (1. + .9 * exp(-1.6 * p.y)) * (.4 + .6 * ramp(far, .3, 3.2));
    return stone * mix((.6 * luma(light) + .04) * $colors(.7), 2.5 * light, warm);
  }
  vec3 $end() { return 1.2 * $colors(.7); }`,
  },
} satisfies Record<string, Place>;
type Name = keyof typeof PLACES;
const placeOf = (name: Name): Place => PLACES[name];

const shared = (place: Name) => `
  /** A count that the compiler does not know. Direct3D writes out a loop when it knows its end, and then takes a minute to compile. */
  int $upTo(float count) { return int(min(count, 1e4 * uFrame.x)); }
  /** Where a way is after \`t\`. The place bends, so the way does in the place made straight. */
  vec3 $at(vec3 o, vec3 d, float bend, float t) { return vec3(o.x + t * (d.x + .5 * bend * d.z * d.z * t), o.yz + d.yz * t); }
  ${placeOf(place).solid}`;

const lights = (place: Name) => placeOf(place).light && `${placeOf(place).light}
  /** The light that arrives from all around. In the thickness of an opening, what comes from outside. */
  vec3 $around(vec3 p) {
    float deep = $deep(p);
    vec2 at = $unfold(p), off = .8 / vec2(textureSize($light, 0));
    vec3 light = vec3(0.), day = $sky(vec3(0., 1., 0.));
    for (int i = 0; i < $upTo(4.); i++) light += .25 * textureLod($light, fract(at + off * (vec2(i & 1, i >> 1) * 2. - 1.)), 0.).rgb;
    return mix(light, .5 * (day + luma(day)), deep > .01 ? min(.15 + .4 * deep, 1.) : 0.);
  }`;

/** One more bounce of the light: what each part of the wall gets from the rest. */
const RAYS = 220;
const bounce = (place: Name) => placeOf(place).light ? `${shared(place)}${lights(place)}
  vec4 $main(vec2 uv) {
    vec3 p, d, n, a, b, sum = vec3(0.);
    $from(uv, p, d);
    float own = 6.2831853 * random1(hash(uvec2(gl_FragCoord.xy)));
    for (int i = -1; i < $upTo(${RAYS}.); i++) {
      if (i >= 0) {
        float r = (float(i) + .5) / ${RAYS}., turned = float(i) * 2.399963 + own;
        d = n * sqrt(1. - r) + sqrt(r) * (a * cos(turned) + b * sin(turned));
      }
      vec4 hit = $trace(p, d, 0., 0.);
      vec3 q = p + d * hit.w;
      if (i < 0) {
        n = hit.xyz == vec3(0.) ? -d : hit.xyz;
        p = q + n * .004;
        a = normalize(cross(n, vec3(.31, .2, .93)));
        b = cross(n, a);
      } else sum += hit.xyz == vec3(0.) ? $sky(d) : $base(q, hit.xyz) * ($around(q) + $direct(q, hit.xyz, .2 * hit.w));
    }
    return vec4(sum / ${RAYS}., ${placeOf(place).kept ?? "1."});
  }` : NOTHING;
const NOTHING = "vec4 $main(vec2 uv) { return vec4(0.); }";

/** Where the eye is and where it looks. */
const eye = (place: Name) => `
  void $look(vec2 uv, out vec3 eye, out vec3 aim, out float bend) {
    vec2 lead = $pointer * uPointer.z * (uPointer.xy - .5);
    float walked = ($walk * uPhase + uScroll) * $bay, lens = ${placeOf(place).lens};
    bend = .12 * $bend;
    eye = ${placeOf(place).eye};
    aim = vec3((uv - $exit - .16 * lead) * uFrame / lens - vec2(4. * bend, 0.), 1.);
    ${placeOf(place).turn ? `aim.x += ${placeOf(place).turn};` : ""}
    eye.xy += .16 * lead;
  }`;

export default defineBackground({
  label: "Tunnel",
  about: "A place you walk through: a long passage of stone, with the light that falls in from outside.",
  family: "Light",
  version: 2,
  loop: 48,
  still: 6,
  controls: {
    place: main(choice("Place", { passage: "Passage", arcade: "Arcade", stairs: "Stairs", canyon: "Canyon" }, "passage")),
    exit: main(point("Exit", 32, 42)),
    bend: percent("Bend", 0, 100, -100),
    bay: percent("Section length", 320, 900, 150),
    haze: main(percent("Haze", 35)),
    walk: cycles("Walk", 4, 8),
    pointer: percent("Pointer", 0),
    colors: palette("Floor, walls, air, light", [[0, "#7d776e"], [0.35, "#b5aea4"], [0.7, "#b9c8d6"], [1, "#fff1da"]]),
  },
  variants: {
    passage: { label: "Skylit Passage", tone: "dark", values: {} },
    arcade: {
      label: "White Arcade",
      tone: "light",
      values: {
        place: "arcade", exit: [37, 45], bend: -35, bay: 210,
        colors: [[0, "#d6ccc4"], [0.35, "#f4f3f1"], [0.7, "#86b6de"], [1, "#fff6ec"]],
      },
    },
    stairs: {
      label: "Stairwell",
      tone: "dark",
      values: {
        place: "stairs", exit: [66, 63], bay: 160, haze: 27, walk: 1,
        colors: [[0, "#5a3a22"], [0.35, "#e4e0d8"], [0.7, "#3d6f8f"], [1, "#ffe3bd"]],
      },
    },
    canyon: {
      label: "Slot Canyon",
      tone: "dark",
      values: {
        place: "canyon", exit: [40, 36], bay: 700, haze: 10, walk: 1,
        colors: [[0, "#f0d9b8"], [0.35, "#efb594"], [0.7, "#a9bfe8"], [1, "#fff0d8"]],
      },
    },
  },
  passes: [
    { name: "none", size: 1, once: true, glsl: NOTHING },
    { name: "first", size: 96, once: true, reads: { light: "none" }, glsl: ({ place }) => bounce(place) },
    { name: "second", size: 96, once: true, reads: { light: "first" }, glsl: ({ place }) => bounce(place) },
    { name: "third", size: 96, once: true, reads: { light: "second" }, glsl: ({ place }) => bounce(place) },
    {
      // The shapes alone, to know in which pixels something ends.
      name: "shape",
      glsl: ({ place }) => `${shared(place)}${eye(place)}
      vec4 $main(vec2 uv) {
        vec3 o, d;
        float bend;
        $look(uv, o, d, bend);
        vec4 hit = $trace(o, d, bend, 0.);
        return vec4(hit.xyz, 1. / max(hit.w, .01));
      }`,
    },
  ],
  reads: { light: "third", shape: "shape" },
  glsl: ({ place }) => `${shared(place)}${lights(place) ?? ""}${eye(place)}
  /** The bays that are different: after all of them the walk begins again. */
  float $laps() { return max($walk, 1.); }
  // How far the noise has turned, for what moves.
  float $stir = 0.;
  /** Two noises of several sizes. \`q.x\` counts bays, and \`many\` is cells in each unit. */
  vec2 $cloud(vec2 q, vec2 many, int octaves, float gain, uint seed, vec2 pixel) {
    vec2 sum = vec2(0.);
    float weight = 1., total = 0.;
    for (int i = 0; i < $upTo(float(octaves)); i++) {
      float seen = detailFade(max(pixel.x * many.x / $bay, pixel.y * many.y));
      vec2 p = q * many, cell = floor(p), f = p - cell, u = f * f * f * (f * (f * 6. - 15.) + 10.), part = vec2(0.);
      if (seen > 0.) for (int k = 0; k < $upTo(4.); k++) {
        vec2 c = vec2(k & 1, k >> 1), w = mix(1. - u, u, c);
        vec4 lean = noiseCorner(vec2(mod(cell.x + c.x, $laps() * many.x), cell.y + c.y), seed, $stir);
        part += w.x * w.y * vec2(dot(lean.xy, f - c), dot(lean.zw, f - c));
      }
      sum += weight * seen * part;
      total += weight;
      weight *= gain;
      many *= 2.;
      seed += 7919u;
    }
    return sum / total;
  }
  ${placeOf(place).skin}
  vec4 $background(vec2 uv) {
    vec3 eye, aim, sum = vec3(0.);
    float bend, lens = ${placeOf(place).lens};
    $look(uv, eye, aim, bend);
    // Sample a grid only where something ends inside the pixel. On a flat wall 1 / far changes evenly.
    vec3 one = vec3(1. / uSize, 0.);
    vec4 c = texture($shape, uv), r = texture($shape, uv + one.xz), l = texture($shape, uv - one.xz), t = texture($shape, uv + one.zy), b = texture($shape, uv - one.zy);
    vec3 turned = abs(l.xyz - r.xyz) + abs(t.xyz - b.xyz);
    int looks = turned.x + turned.y + turned.z > .3 || max(abs(l.w + r.w - 2. * c.w), abs(t.w + b.w - 2. * c.w)) > .004 * c.w ? ${place === "stairs" ? "16" : "4"} : 1;
    float from = .96 / max(max(max(l.w, r.w), max(t.w, b.w)), c.w);
    for (int i = 0; i < looks; i++) {
      vec3 d = aim;
      if (looks > 1) d.xy += ${place === "stairs"
        ? "mat2(4., 1., -1., 4.) * (vec2(i & 3, i >> 2) - 1.5) / 16."
        : "mat2(.375, .125, -.125, .375) * (vec2(i & 1, i >> 1) * 2. - 1.)"} * uTexel / lens;
      vec4 hit = $trace(eye, d, bend, from);
      vec3 way = normalize(d + vec3(bend * hit.w, 0., 0.));
      // A pixel is long on a wall that is seen from its side.
      float pixel = hit.w * uTexel / lens;
      vec3 light = $seen($at(eye, d, bend, hit.w), way, hit.xyz, bend, hit.w, vec2(pixel / max(abs(dot(way, hit.xyz)), .02), pixel));
      light = mix($end(), light, exp(-pow(hit.w * .16 * $haze, 1.5)));
      ${place === "passage" ? "light += $air(eye, d, bend, hit.w);" : ""}
      sum += (${placeOf(place).tone}) / float(looks);
    }
    return vec4(sum, 1.);
  }`,
});
