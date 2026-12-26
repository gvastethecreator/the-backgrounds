import{t as e}from"./area.js";import{t}from"./glyph.js";import{t as n}from"./pyramid.js";import{a as r,c as i,l as a,o,r as s,s as c,u as l}from"./piece.js";var u={unroll:`vec2 unroll(vec2 p, float bend) {
    vec2 arm = vec2(bend * p.x, 1. - bend * p.y);
    return vec2(atan(arm.x, arm.y), 1. - length(arm)) / bend;
  }`},d=`21d13l du1xbp 8hpzc2 7pl3p4 58rzxs 5gmp2h e0yj3v c79oae g6buvj 66ub2k 6eza6a 6op668 3n9bvk 4098dp h3m0vi 4d2fos agqn6w 9u4mhq bd3lq2 9fg1d fp0882 h7ykle 3nbqzk c0i9ll 1m3nwp 1tuegf 1bnsa2 e3w4wq a8m9ne gm0prk ijbmu mvcfg am106r 553p57 4iypw6 4pcssr 8m6pcl 47e1rc 7wv6p7 40f66d 9p8mpf 7nxekj 9qrxgz a2fnlk g4ie7s g8hmjs t48bt dq8v6j 3ivdky ci6c37 6eb4id 11mx6d 6wcylh 6pn5b2 8i3gjs 2ylf13 ghcrqs chqg2o ddjv7c 1lso8c hkp25k 7qaik6 4pfpdt b0ru0w em754v at9ews 7xcnds dgzf44 44uqdr 2yotu0 5f23ll 684j4b dfjdan avbirk 1u9agx 5sgstf ano6t8 4yvkxv c7rffz 94em4u 3pn7zv es7v23 f4uwv4 9tmjv9 73d7u5 amxl6k bs2e8o 8ftv7b 6lf33z 34ea26 h8odbd 1lrt1g a1xwad aokp1x 6ygjv8 8mb44n 3wb4hk ai4nmj gs7dzr 7jkdwu abwa6o 5ir48r 55kn3n 4jc6ep 3j1wpr 9dy3eu bykmqw gwshs eswidl 1u3c6k 7tuofx c6iasj 9sqmvh 2gkeon h4q6yb 3pqsnb 2prmgm 8w3prc gl50ye 55wyp9 4rrw6m 187d39 3507xv dpc691 gyisgf 8u57mm 5tazg2 5rn016 8b2t2m 1bc0oa fnja9z bp6ht6 fnd2a0 fxw0pb 2d23dw hmgiza 5fn7x1 6m0qce d40pf4 ewyyf5 765kw7 ctrdxd 3kbw01 9es2v4 g1h730 2bh1za 8ocyri 8elnwt 2ea0cd 2pahbu 20cqyt gpg84f b0nb6v 9glsvu a0bk4t 9ximky 2v2hn4 ci3to1 zju75 h4ngv4 g3vo0c tiytx biijkk anim7r 5jubrn 2uw06v ax18yk 6l01f6 gtbhip 19hefh hjnkbl c1wd7u cmnm9q eu3qm8 errbpk 2fg362 6b9wa5 3foqyb f54kiw 73gq5l a9d6ju 6s9i60 4qghi 4qr0vd fmvud6 3x8jpt 5sok5v hku05d 45djjm 9wmh84 4mv43g 5ubsld gp6ejz 1ir2jf 4ow71k 2dwiox 380vuf czlgez anyesa adetyk 615tqk gf227e erruv9 17dl8k 6hdca`.split(` `).map(e=>`${parseInt(e,36)}u`),f={blueNoise:`float blueNoise(vec2 cell) {
    const uint table[${d.length}] = uint[${d.length}](${d.join()});
    ivec2 at = ivec2(mod(cell, 32.));
    int i = at.y * 32 + at.x;
    return (float(table[i / 5] >> (i % 5) * 6 & 63u) + .5) / 64.;
  }`},p={cellPlace:`vec2 cellPlace(vec2 uv, vec2 cell, vec2 count) {
    return (uv - .5) * uFrame / (cell * uPx) + .5 * count;
  }`,cellUv:`vec2 cellUv(vec2 place, vec2 cell, vec2 count) {
    return (place - .5 * count) * cell * uPx / uFrame + .5;
  }`,meanLight:`vec4 meanLight(sampler2D picture, vec2 from, vec2 to) {
    from = clamp(from, 0., 1.);
    to = clamp(to, 0., 1.);
    ivec2 reads = clamp(ivec2(ceil((to - from) * vec2(textureSize(picture, 0)) * .5)), 1, 32);
    vec4 sum = vec4(0.);
    for (int i = 0; i < reads.x * reads.y; i++) {
      vec2 at = (vec2(i % reads.x, i / reads.x) + .5) / vec2(reads);
      sum += textureLod(picture, mix(from, to, at), 0.);
    }
    return sum / float(reads.x * reads.y);
  }`},m={luma:`float luma(vec3 light) { return dot(light, vec3(.2126, .7152, .0722)); }`,toOklab:`vec3 toOklab(vec3 light) {
    vec3 cones = pow(max(light * mat3(
      .4122214708, .5363325363, .0514459929,
      .2119034982, .6806995451, .1073969566,
      .0883024619, .2817188376, .6299787005), 0.), vec3(1. / 3.));
    return cones * mat3(
      .2104542553, .793617785, -.0040720468,
      1.9779984951, -2.428592205, .4505937099,
      .0259040371, .7827717662, -.808675766);
  }`,fromOklab:`vec3 fromOklab(vec3 lab) {
    vec3 cones = lab * mat3(
      1., .3963377774, .2158037573,
      1., -.1055613458, -.0638541728,
      1., -.0894841775, -1.291485548);
    return max(cones * cones * cones * mat3(
      4.0767416621, -3.3077115913, .2309699292,
      -1.2684380046, 2.6097574011, -.3413193965,
      -.0041960863, -.7034186147, 1.707614701), 0.);
  }`,mixOklab:`vec3 mixOklab(vec3 a, vec3 b, float amount) {
    return fromOklab(mix(toOklab(a), toOklab(b), amount));
  }`},h={curve:`float curve(float value, float steep, float bend) {
    return 2. * value / max(steep + sqrt(steep * steep + 2. * abs(value) * bend), 1e-6);
  }`},g={ramp:`float ramp(float value, float start, float stop) {
    float at = clamp((value - start) / (stop - start), 0., 1.);
    return at * at * (3. - 2. * at);
  }`,edge:`float edge(float distance, float footprint) {
    return clamp(distance / footprint + .5, 0., 1.);
  }`,line:`float line(float distance, float width, float footprint) {
    float drawn = max(width, footprint);
    return edge(drawn * .5 - abs(distance), footprint) * min(width / drawn, 1.);
  }`,detailFade:`float detailFade(float footprint) { return ramp(footprint, .75, .35); }`},_={flute:`vec3 flute(float x, float width, float depth) {
    x /= width;
    x = (x - floor(x)) * 2. - 1.;
    float joint = ramp(abs(x), .75, 1.);
    return vec3(tan(asin(.95 * x / 1.5) - asin(.95 * x)) * depth * width, 1. - .5 * joint * joint, exp(-69.444 * (x + .55) * (x + .55)));
  }`},v={centered:`vec2 centered(vec2 uv) { return (uv - .5) * uFrame; }`,mirror:`vec2 mirror(vec2 uv) { return 1. - abs(1. - mod(uv, 2.)); }`},y={fineGrain:`vec3 fineGrain(vec3 light, vec2 p, float amount, uint seed) {
    vec2 g = p / uPx + 4096.;
    float grain = noise2(mat2(.8, .6, -.6, .8) * g * .61, seed, 0.).x + .7 * noise2(mat2(.6, .8, -.8, .6) * g * .29, seed + 1u, 0.).x;
    vec3 seen = max(pow(light, vec3(1. / 3.)) + .11 * amount * grain * detailFade(.5 * uTexel / uPx), 0.);
    return seen * seen * seen;
  }`},b={ground:`vec4 ground(vec2 p, float tilt, float lens) {
    float down = lens * cos(tilt) - p.y * sin(tilt);
    if (down < 1e-4) return vec4(0.);
    return vec4(p.x, lens * sin(tilt) + p.y * cos(tilt), uTexel, uTexel * length(vec2(p.x * sin(tilt), lens)) / down) / down;
  }`},x={hash:`uint hash(uvec2 p) {
    uint h = p.x * 0xdf8b268fu ^ (p.y << 16 | p.y >> 16) * 0xd00ddf43u;
    h = (h ^ h >> 15) * 0x1754dc91u;
    h = (h ^ h >> 13) * 0x1411e4b3u;
    return h ^ h >> 16;
  }`,hashCell:`uint hashCell(vec2 cell, uint seed) {
    return hash(uvec2(ivec2(cell)) + uvec2(seed, seed << 16 | seed >> 16));
  }`,random1:`float random1(uint bits) { return float(bits >> 8) / 16777216.; }`,random2:`vec2 random2(uint bits) { return vec2(bits & 65535u, bits >> 16) / 65536.; }`,random3:`vec3 random3(uint bits) {
    return vec3(bits & 1023u, bits >> 10 & 1023u, bits >> 20 & 1023u) / 1024.;
  }`},S={hexagon:`vec4 hexagon(vec2 p) {
    const vec2 grid = vec2(1., 1.7320508);
    vec2 even = floor(p / grid + .5) * grid, odd = (floor(p / grid) + .5) * grid;
    vec2 a = p - even, b = p - odd;
    return dot(a, a) < dot(b, b) ? vec4(a, even) : vec4(b, odd);
  }`,hexagonId:`vec2 hexagonId(vec2 center) { return floor(center * vec2(2., 1.1547005) + .5); }`,hexagonBorder:`vec3 hexagonBorder(vec2 local) {
    vec3 far = vec3(local.x, dot(local, vec2(.5, .8660254)), dot(local, vec2(-.5, .8660254))), size = abs(far);
    if (size.x >= size.y && size.x >= size.z) return vec3(.5 - size.x, far.x < 0. ? -1. : 1., 0.);
    return size.y >= size.z
      ? vec3(.5 - size.y, vec2(.5, .8660254) * (far.y < 0. ? -1. : 1.))
      : vec3(.5 - size.z, vec2(-.5, .8660254) * (far.z < 0. ? -1. : 1.));
  }`},C={inkCover:`float inkCover(vec3 light, vec3 paper, bool darker) {
    vec3 cover = darker ? (paper - light) / max(paper, 1e-3) : (light - paper) / max(1. - paper, 1e-3);
    return clamp(max(cover.r, max(cover.g, cover.b)), 0., 1.);
  }`,inkColor:`vec3 inkColor(vec3 light, vec3 paper, float cover) {
    return clamp(paper + (light - paper) / max(cover, 1e-3), 0., 1.);
  }`},w={pieceNormal:`vec3 pieceNormal(vec2 tilt, vec2 way, float inside, float round) {
    float turned = clamp(1. - inside / max(round, 1e-5), 0., 1.);
    return normalize(vec3(tilt + way * turned / sqrt(1.02 - turned * turned), 1.));
  }`,pieceLight:`vec2 pieceLight(vec3 normal, vec3 sun, float gloss) {
    float glint = max(dot(normal, normalize(sun + vec3(0., 0., 1.))), 0.);
    return vec2(max(dot(normal, sun), 0.), pow(glint, gloss));
  }`},T={cover:`vec2 cover(vec2 uv, vec2 size, vec2 focus) {
    vec2 part = uFrame / size;
    return focus + (uv - focus) * part / max(part.x, part.y);
  }`,contain:`vec2 contain(vec2 uv, vec2 size, vec2 focus) {
    vec2 part = uFrame / size;
    return focus + (uv - focus) * part / min(part.x, part.y);
  }`,within:`float within(vec2 at) {
    vec2 far = (abs(at - .5) - .5) / max(fwidth(at), 1e-6);
    return clamp(.5 - max(far.x, far.y), 0., 1.);
  }`,haze:`vec4 haze(sampler2D file, vec2 uv, float wide) {
    vec2 size = vec2(textureSize(file, 0));
    float level = max(0., log2(wide * min(size.x, size.y)));
    size *= exp2(-level);
    vec2 p = uv * size, at = floor(p), f = p - at - .5;
    // Nine reads that leave as softly as they come, so that no square is seen.
    vec2 weights[3] = vec2[3](.5 * (.5 - f) * (.5 - f), .75 - f * f, .5 * (.5 + f) * (.5 + f));
    vec4 sum = vec4(0.);
    for (int i = 0; i < 9; i++) {
      ivec2 to = ivec2(i % 3, i / 3);
      sum += weights[to.x].x * weights[to.y].y
        * textureLod(file, (at + vec2(to) - .5) / size, level);
    }
    return sum;
  }`},E={mergeNone:`mat2x3 mergeNone() { return mat2x3(0., 0., 0., 0., 1e-12, -1.); }`,mergeAdd:`void mergeAdd(inout mat2x3 sum, vec2 s, float radius, float join) {
    if (radius < 4e-4) return;
    float far = dot(s, s);
    sum += mat2x3(s, far, radius, 1., 0.) * exp(clamp(radius * (1. - far) / join, -30., 30.));
  }`,mergeOver:`mat2x3 mergeOver(mat2x3 under, mat2x3 sum, float join) {
    float height = join * log(sum[1].y), part = clamp(.5 + .5 * (under[1].z - height) / join, 0., 1.);
    sum /= sum[1].y;
    sum[1].z = height;
    under = under * part + sum * (1. - part);
    under[1].z += join * part * (1. - part);
    return under;
  }`},D={mosaicSplit:`float mosaicSplit(vec2 cell, uint seed, vec4 crowd) {
    if (crowd.w <= 0.) return 1.;
    vec2 from = (cell + .5 - crowd.xy) / crowd.z;
    float chance = random1(hashCell(cell, seed + 77u));
    return 1. + floor(clamp(crowd.w * (3.4 * exp(-dot(from, from)) + 1.3 * chance * chance), 0., 3.));
  }`,mosaicBits:`uint mosaicBits(vec2 id, uint seed) {
    vec2 cell = floor(id);
    return hash(uvec2(hashCell(cell, seed), uint((id.x - cell.x) * 32. + .5)));
  }`,mosaicPoint:`vec2 mosaicPoint(vec2 id, float split, uint seed, float jitter) {
    vec2 cell = floor(id);
    float part = floor((id.x - cell.x) * 32. + .5), row = floor(part / split);
    return cell + (vec2(part - row * split, row) + .5 + .9 * jitter * (random2(mosaicBits(id, seed)) - .5)) / split;
  }`,mosaicPiece:`vec2 mosaicPiece(vec2 p, uint seed, float jitter, vec4 crowd) {
    vec2 base = floor(p - .5), found = base;
    float nearest = 99.;
    for (int k = 0; k < 16; k++) {
      vec2 cell = base + vec2(k & 3, k >> 2) - 1.;
      float split = mosaicSplit(cell, seed, crowd);
      for (float part = 0.; part < split * split; part++) {
        vec2 id = cell + vec2(part / 32., 0.), to = mosaicPoint(id, split, seed, jitter) - p;
        float far = dot(to, to);
        if (far < nearest) { nearest = far; found = id; }
      }
    }
    return found;
  }`,mosaicBorder:`vec4 mosaicBorder(vec2 p, vec2 id, uint seed, float jitter, vec4 crowd, float round) {
    vec2 base = floor(p - .5), own = mosaicPoint(id, mosaicSplit(floor(id), seed, crowd), seed, jitter) - p, way = vec2(0.), ways = way, other = id;
    float nearest = 99., sum = 0.;
    for (int k = 0; k < 36; k++) {
      vec2 cell = base + vec2(k % 6, k / 6) - 2.;
      float split = mosaicSplit(cell, seed, crowd);
      for (float part = 0.; part < split * split; part++) {
        vec2 next = cell + vec2(part / 32., 0.);
        if (next == id) continue;
        vec2 to = mosaicPoint(next, split, seed, jitter) - p, across = normalize(to - own);
        float far = .5 * dot(to + own, across), weight = exp(-far / max(round, 1e-3));
        sum += weight;
        ways += weight * across;
        if (far < nearest) { nearest = far; way = across; other = next; }
      }
    }
    if (round > 0.) { nearest = -round * log(max(sum, 1e-30)); way = ways; }
    return vec4(nearest, atan(way.y, way.x), other);
  }`},O={noiseCorner:`vec4 noiseCorner(vec2 cell, uint seed, float turn) {
    uint bits = hashCell(cell, seed);
    vec2 spin = vec2(cos(turn), (bits & 1u) == 0u ? sin(turn) : -sin(turn));
    vec4 lean = vec4(random2(bits), random2(hash(uvec2(bits, 7)))) * 2. - 1.;
    return vec4(
      lean.xy * spin.x + vec2(lean.y, -lean.x) * spin.y,
      lean.zw * spin.x + vec2(lean.w, -lean.z) * spin.y);
  }`,noise2:`vec2 noise2(vec2 p, uint seed, float turn) {
    vec2 cell = floor(p), f = p - cell;
    vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec4 a = noiseCorner(cell, seed, turn), b = noiseCorner(cell + vec2(1, 0), seed, turn);
    vec4 c = noiseCorner(cell + vec2(0, 1), seed, turn), d = noiseCorner(cell + 1., seed, turn);
    vec2 g = f - vec2(1, 0), h = f - vec2(0, 1), i = f - 1.;
    return mix(
      mix(vec2(dot(a.xy, f), dot(a.zw, f)), vec2(dot(b.xy, g), dot(b.zw, g)), u.x),
      mix(vec2(dot(c.xy, h), dot(c.zw, h)), vec2(dot(d.xy, i), dot(d.zw, i)), u.x), u.y);
  }`,noiseSlope:`vec3 noiseSlope(vec2 p, uint seed, float turn) {
    vec2 cell = floor(p), f = p - cell;
    vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
    vec2 a = noiseCorner(cell, seed, turn).xy, b = noiseCorner(cell + vec2(1, 0), seed, turn).xy;
    vec2 c = noiseCorner(cell + vec2(0, 1), seed, turn).xy, d = noiseCorner(cell + 1., seed, turn).xy;
    float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - 1.);
    float cross = va - vb - vc + vd;
    return vec3(
      va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * cross,
      a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d)
        + du * (u.yx * cross + vec2(vb, vc) - va));
  }`,fbm2:`vec2 fbm2(vec2 p, int octaves, float gain, uint seed, float turn, float footprint) {
    vec2 sum = vec2(0.);
    float total = 0., weight = 1., size = 1.;
    for (int i = 0; i < octaves; i++) {
      float seen = detailFade(footprint * size);
      total += weight;
      if (seen > 0.) sum += noise2(p * size, seed + uint(i) * 7919u, turn) * weight * seen;
      weight *= gain;
      size *= 2.;
    }
    return sum / total;
  }`,stir:`vec2 stir(vec2 p, float amount, int steps, uint seed, float turn, float footprint) {
    for (int i = 0; i < steps; i++) {
      float size = exp2(float(i / 2));
      vec2 slope = noiseSlope(p * size, seed + uint(i) * 7919u, turn).yz;
      p += vec2(slope.y, -slope.x) * amount * detailFade(footprint * size) / size;
    }
    return p;
  }`},k={scatter:`float scatter(float facing, float forward) {
    float even = 1. + forward * (forward - 2. * facing);
    return (1. - forward * forward) / (even * sqrt(even));
  }`},A={foldedSheet:`vec2 foldedSheet(vec2 at, vec2 scale, vec4 tall, vec4 along, vec4 across, vec4 phase, float blur, float pixel, vec4 fibers) {
    // Along the sheet the waves step by a fixed angle, so only the first one costs a sine.
    float ds = 2. / 27.;
    phase += along * at.x - across;
    vec4 rise = sin(phase), run = cos(phase), stepRise = sin(across * ds), stepRun = cos(across * ds);
    float s = -1., q0 = 0., q1 = 0., sum = 0., from = 0.;
    for (int j = 0; j < 28; j++) {
      float q2 = s + dot(tall, rise) - at.y;
      if (j > 1) {
        // From one middle to the next, with the node as handle: lo + 2 B t + A t².
        float lo = .5 * (q0 + q1), hi = .5 * (q1 + q2), A = lo - 2. * q1 + hi, B = q1 - lo;
        if (abs(A) < 1e-4) { B -= .5 * (1e-4 - A); A = 1e-4; }
        float lean = dot(tall * along, run) * scale.x;
        float w = length(vec2(scale.y, lean)) * max(1.2 * pixel, blur / scale.y);
        // Where both ways of the parabola enter the pixel and leave it. Four widths make a soft pixel:
        // a single one draws a second line next to a blurred fold.
        vec4 reach = w * vec4(.25, .5, .75, 1.), above = B * B - A * (lo + reach), under = sqrt(max(above + 2. * A * reach, 0.));
        above = sqrt(max(above, 0.));
        vec4 t0 = clamp((above - B) / A, 0., 1.), t1 = clamp((under - B) / A, 0., 1.);
        vec4 t2 = clamp((-above - B) / A, 0., 1.), t3 = clamp((-under - B) / A, 0., 1.);
        vec2 much = abs(vec2(t0.w - t1.w, t2.w - t3.w)) * ds;
        vec2 where = s + (.5 * vec2(t0.w + t1.w, t2.w + t3.w) - 1.5) * ds;
        vec2 part = vec2(dot(abs(t0 - t1), vec4(1)), dot(abs(t2 - t3), vec4(1))) * .2 * ds / w;
        part *= (1. - where * where) * (1. - where * where);
        // They fade when the pixel holds more than one.
        float fine = 19.;
        for (int k = 0; k < 3; k++) {
          part *= 1. + fibers.w * cos(where * fine + fibers[k]) * exp(-.02 * much * much * fine * fine);
          fine *= 2.4622888;
        }
        sum += part.x + part.y;
        from += dot(part, where);
      }
      q0 = q1; q1 = q2; s += ds;
      vec4 last = rise;
      rise = rise * stepRun + run * stepRise;
      run = run * stepRun - last * stepRise;
    }
    return vec2(sum, from / max(sum, 1e-4));
  }`},j={airPath:`float airPath(float level, float rise) {
    float wide = sqrt(1.5707963 * level), up = wide / ((wide - 1.) * abs(rise) + 1.);
    if (rise >= 0.) return up;
    float lowest = max(level * sqrt(1. - rise * rise), 1.);
    return 2. * sqrt(1.5707963 * lowest) * exp(min(level - lowest, 50.)) - up;
  }`,sunlight:`vec3 sunlight(float rise, vec3 air, float haze) {
    vec3 thin = .42 * air / (air.r + air.g + air.b);
    return exp(-thin * airPath(795., rise) - (.005 + .06 * haze * haze) * airPath(5300., rise)
      - vec3(.012, .034, .0015) / sqrt(rise * rise + .008));
  }`,sky:`vec3 sky(vec3 look, vec3 sun, vec3 air, float haze) {
    const float R = 6360.;
    const vec3 OZONE = vec3(.00078, .00226, .0001);
    vec3 thin = .0524 * air / (air.r + air.g + air.b), light = vec3(0.), lost = light;
    float dust = .004 + .05 * haze * haze, y = max(look.y, 0.), facing = dot(look, sun);
    float far = sqrt(R * R * y * y + 766800.) - R * y, low = min(sun.y, 0.), high = max(sun.y, 0.);
    // How much of it turns this way: air spreads it almost evenly, and dust sends it forward.
    float even = .0597 * (1. + facing * facing);
    float halo = .0195 * (1. + facing * facing) / pow(1.5776 - 1.52 * facing, 1.5);
    halo *= 1. + ramp(sun.y, .1, .4);
    // The light that has already bounced. It comes from high up, and turns blue when the sun goes down.
    vec3 around = (.025 + .04 * ramp(high, 0., .35)) * exp2(57. * low) * exp(-.24 * thin * airPath(795., high)
      - OZONE * 15. * (1. - low) / sqrt(high * high + .008));
    around *= pow(air / max(air.r, max(air.g, air.b)), vec3(.5 * ramp(sun.y, .03, -.1)));
    // The last red fades before the shadow of the Earth leaves only a thin slice of it.
    float last = ramp(sun.y, -.24, -.165);
    for (int i = 0; i < 16; i++) {
      float at = (float(i) + .5) / 16., way = far * at * at, run = far * at / 8.;
      float r = sqrt(way * way + 2. * R * way * y + R * R);
      float h = way * (way + 2. * R * y) / (r + R), rise = (R * sun.y + way * facing) / r;
      vec2 mass = exp(-h / vec2(8., 1.2));
      float above = ramp(h, 40., 10.);
      if (rise < 0.) above = 2. * ramp(h - .5 * R * rise * rise, 40., 10.) - above;
      vec3 taken = .5 * run * (thin * mass.x + dust * mass.y + OZONE * max(1. - abs(h - 25.) / 15., 0.));
      vec3 before = thin * 8. * mass.x * airPath((R + h) / 8., rise)
        + dust * 1.2 * mass.y * airPath((R + h) / 1.2, rise) + OZONE * 15. * above / sqrt(rise * rise + .008);
      lost += taken;
      light += exp(-lost) * run * (last * exp(-before) * (thin * mass.x * even + dust * mass.y * halo)
        + around * (thin * mass.x + dust * mass.y));
      lost += taken;
    }
    light *= 12. * exp2(1.6 * ramp(sun.y, .3, 0.) - 51.6 * max(low, -.22));
    light = pow(1. - exp(-light), vec3(1.2));
    light = max(mix(vec3(luma(light)), light, 1.5), 0.);
    // What would be lemon is gold.
    light.g *= 1. - .16 * max(light.r - light.b, 0.);
    return light
      + vec3(.0028, .0078, .029) * ramp(sun.y, .02, -.3) * (1. + vec3(2.6, 2.6, 1.8) * exp(-6. * y));
  }`},M={softEdge:`float softEdge(float inside, float blur) {
    float x = clamp(inside / max(blur, .4 * uTexel), -4., 4.);
    return .5 + .5 * tanh(x * (.8 + .036 * x * x));
  }`,softBand:`float softBand(float away, float radius, float blur) {
    return softEdge(radius - away, blur) + softEdge(radius + away, blur) - 1.;
  }`,softDisc:`float softDisc(vec2 p, float radius, float blur) {
    float k = radius / max(blur, .4 * uTexel);
    return softBand(length(p), radius, blur) * (1. - exp(-.5 * k * k)) / max(softBand(0., radius, blur), 1e-4);
  }`,softBar:`float softBar(vec2 p, vec2 reach, float radius, float blur) {
    float along = clamp(dot(p, reach) / max(dot(reach, reach), 1e-8), -1., 1.);
    return softBand(length(p - along * reach), radius, blur);
  }`,softArch:`float softArch(vec2 p, float tall, float radius, float blur) {
    return softBand(length(vec2(p.x, max(p.y, 0.))), radius, blur) * softEdge(p.y + tall, blur);
  }`,bokeh:`float bokeh(float q, float blur, float rim) {
    float ring = (q - 1. + blur + .04) / (.05 + .5 * blur);
    return ramp(q, 1. + blur, 1. - blur) * (.62 + .3 * ramp(q, .1, 1.) + rim * exp(-ring * ring));
  }`},N={spectrum:`vec3 spectrum(float at) {
    vec3 d = vec3(at - .8, at - .5, at - .18);
    return exp(-d * d / vec3(.032, .022, .03)) + vec3(.22 * exp(-at * at / .012), 0., 0.);
  }`},P={spray:`vec2 spray(vec2 g, float size, float big, float many, uint seed) {
    g = mat2(.8, .6, -.6, .8) * g / size;
    vec2 cell = floor(g), local = g - cell;
    uint bits = hashCell(cell, seed);
    vec3 dice = random3(bits);
    float radius = big * (.35 + .65 * dice.z * dice.z);
    vec2 middle = mix(vec2(radius), vec2(1. - radius), dice.xy), more = random2(hash(uvec2(bits, 5)));
    return vec2(edge(radius - length(local - middle), uTexel / (uPx * size)) * step(more.x, many), 2. * more.y - 1.);
  }`},F={stars:`vec3 stars(vec2 p, float amount, uint seed, float turn, float footprint) {
    vec3 light = vec3(0.);
    for (int i = 0; i < 3; i++) {
      float size = 5. * exp2(1.35 * float(i)), print = footprint * size;
      vec2 at = p * size, corner = floor(at - .5);
      for (int j = 0; j < 4; j++) {
        vec2 cell = corner + vec2(j & 1, j >> 1);
        uint bits = hashCell(cell, seed + uint(i) * 131u), more = hash(uvec2(bits, 5));
        vec3 dice = random3(bits), other = random3(more);
        vec2 off = at - cell - random2(hash(uvec2(more, 3)));
        // For each bright one there are many faint ones.
        float bright = .02 + pow(dice.y, 8.);
        float wide = (.0045 + .0105 * sqrt(bright)) * exp2(.7 * float(i)), drawn = max(wide, .75 * print);
        float spot = exp(-dot(off, off) / (drawn * drawn)) * wide * wide / (drawn * drawn);
        float twinkle = 1. + .35 * sin(turn * (1. + floor(3. * other.y)) + 6.2831853 * other.x);
        vec3 heat = mix(mix(vec3(1., .62, .36), vec3(1., .95, .9), min(2. * other.z, 1.)), vec3(.62, .76, 1.), max(2. * other.z - 1., 0.));
        light += heat * spot * bright * twinkle * ramp(amount * 1.05, dice.x, dice.x + .02);
      }
    }
    return 10. * light;
  }`},I={stroke:`float stroke(vec2 p, vec2 start, vec2 stop) {
    vec2 way = stop - start, from = p - start;
    return length(from - way * clamp(dot(from, way) / max(dot(way, way), 1e-9), 0., 1.));
  }`,over:`float over(float a, float b) { return a + b - a * b; }`},L={softBox:`float softBox(vec3 way, vec3 at, vec2 size, float blur) {
    vec3 side = normalize(vec3(at.z, 0., -at.x));
    float ahead = dot(way, at);
    vec2 q = vec2(dot(way, side), dot(way, cross(at, side))) / max(ahead, .05);
    // One edge less the other: when the blur is larger than the box, it pales instead of growing.
    return (ramp(q.x, -size.x - blur, -size.x + blur) - ramp(q.x, size.x - blur, size.x + blur))
      * (ramp(q.y, -size.y - blur, -size.y + blur) - ramp(q.y, size.y - blur, size.y + blur)) * ramp(ahead, 0., .25);
  }`,studioLight:`vec3 studioLight(vec3 way, float turn, float blur) {
    vec3 at = vec3(way.x * cos(turn) - way.z * sin(turn), way.y, way.x * sin(turn) + way.z * cos(turn));
    blur = max(blur, .008);
    float wall = mix(1., .12, ramp(at.y, -.1, .65)) + .3 * ramp(at.y, .7, 1.), below = mix(.02, .7, ramp(at.y, -.1, -.95));
    return vec3(
      mix(below, wall, ramp(at.y, -.1 - blur, -.1 + blur)),
      softBox(at, vec3(-.5735, .5735, .585), vec2(.62, .42), blur) * (.45 + .65 * ramp(at.y, .1, .95)),
      softBox(at, vec3(.92, .12, .373), vec2(.09, .85), blur));
  }`},R={sunEdge:`float sunEdge(float past, float blur) { return ramp(past / blur, -.5, .5); }`,sunStrip:`float sunStrip(float away, float radius, float blur) {
    return sunEdge(away + radius, blur) - sunEdge(away - radius, blur);
  }`,sunSlats:`float sunSlats(float at, float open, float blur) {
    vec2 ends = at + vec2(-.5, .5) * blur, whole = floor(ends);
    vec2 sum = whole * open + min(ends - whole, open);
    return (sum.y - sum.x) / blur;
  }`},z={waveOf:`vec3 waveOf(int i, int count, vec2 sizes, float way, float spread, float pace, uint seed) {
    vec3 dice = random3(hashCell(vec2(i, 11), seed));
    float size = sizes.x * pow(sizes.y / sizes.x, (float(i) + dice.x) / float(count));
    // Golden steps share out the ways, and the dice only loosen them.
    float share = float(i) * .618034;
    float angle = way + spread * (1.7 * (share - floor(share)) - 1. + .3 * dice.y);
    return vec3(6.2831853 / size * vec2(cos(angle), sin(angle)), 6.2831853 * (dice.z - uPhase * max(round(pace / sqrt(size)), 1.)));
  }`,waves:`vec4 waves(vec2 p, int count, vec2 sizes, float way, float spread, float pace, uint seed, vec2 right, vec2 up) {
    vec4 sum = vec4(0.);
    float steep = sqrt(2. / float(count));
    for (int i = 0; i < count; i++) {
      vec3 wave = waveOf(i, count, sizes, way, spread, pace, seed);
      vec2 by = vec2(dot(wave.xy, right), dot(wave.xy, up));
      float at = dot(wave.xy, p) + wave.z, k = length(wave.xy), seen = exp(-.25 * dot(by, by));
      sum += vec4(sin(at) * seen / k, cos(at) * seen * wave.xy / k, .5 * steep * (1. - seen * seen)) * steep;
    }
    return sum;
  }`},B={...e,...x,...m,...g,...h,...I,...v,...T,...O,...p,...n,...M,...y,...j,...F,...u,...R,...A,...E,...N,...P,..._,...S,...w,...D,...z,...b,...t,...f,...C,...L,...k},V=`vec4 present(vec4 color) {
  // Light above 1 keeps its hue.
  vec3 light = max(color.rgb / max(color.a, 1e-4), 0.);
  light /= max(1., max(light.r, max(light.g, light.b)));
  vec3 shown = mix(light * 12.92, 1.055 * pow(light, vec3(1. / 2.4)) - .055, step(.0031308, light));
  uvec2 p = uvec2(gl_FragCoord.xy);
  shown += (random1(hash(p)) - random1(hash(p + 8191u))) / 255.;
  return vec4(clamp(shown, 0., 1.) * color.a, color.a);
}
`,H=[3,2],U=`void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  float far = length((p - vec2(.68, .44)) * vec2(1.5, 1.));
  vec3 light = mix(vec3(.42, .17, .09), vec3(.045, .075, .17), smoothstep(.2, 1., p.y));
  light += vec3(.75, .33, .1) * exp(-5. * far) + vec3(1., .8, .5) * smoothstep(.062, .055, far);
  for (int i = 0; i < 4; i++) {
    float n = float(i), x = p.x * (2.4 + 1.3 * n) + 2.7 * n;
    float top = .43 - .1 * n + .05 * sin(x) + .025 * sin(2.3 * x + 1.) + .008 * sin(7.1 * x);
    light = mix(light, mix(vec3(.11, .055, .07), vec3(.006, .01, .02), n / 3.), smoothstep(.004, -.004, p.y - top));
  }
  result = vec4(light, 1.);
}`;function W(e,{fuse:t=!0}={}){let n=[e.background,...e.effects];if(new Set(n.map(({id:e})=>e)).size<n.length)throw Error(`Two pieces of the scene share an id.`);let r=t=>({id:t.id,definition:t.definition,values:l(t),seed:e.background.seed??0}),i=r(e.background),a=e.effects.map(e=>({...r(e),definition:e.definition,mix:e.mix??1})),s=[],c=[],u={},d=/* @__PURE__ */ new Set,f=(e,t)=>{let n=function(e){let t=/* @__PURE__ */ new Map,n=e=>{for(let[r,i]of Object.entries(B))!t.has(r)&&RegExp(`\\b${r}\\(`).test(e)&&i!==e&&(n(i),t.set(r,i))};return n(e),[...t.values(),e].join(`
`)}(e).replace(/\/\/.*|\/\*[\s\S]*?\*\//g,``).replace(/\s+/g,` `).replace(/ ?([{}();,=*/<>?:&|^]) ?/g,`$1`).trim();s.includes(n)||s.push(n),c.push({shader:s.indexOf(n),...t})},p=({id:e},t,n)=>{let r=n.src?`file:${e}/${t}`:`file:sample`;return n.src?u[r]=n:c.some(({output:e})=>e===r)||f(U,{values:{},reads:{},output:r,size:540,once:!0}),n.seconds&&d.add(r),r},m=(e,t)=>{for(let n of e.definition.passes??[]){let{code:r,values:i,files:a}=X(e,n.glsl,`p_`,p),{samplers:o,reads:s}=C(e,n.reads,`p_`,t),c={...s,...a},l=S(e,n.name);if(n.once&&!q(e,n,r))throw Error(`"${n.name}" of ${e.definition.label} is drawn once, so nothing in it can move.`);let u=n.once&&!Object.values(c).some(e=>d.has(e));n.once&&!u&&d.add(l),f(`${o}${r}
void main() { result = p_main(gl_FragCoord.xy / uSize); }`,{values:i,reads:c,output:l,...n.size&&{size:n.size},...n.cell&&{cell:n.cell(e.values)},...n.memory&&{memory:n.memory},...u&&{once:u}})}},h=(e,t,[n,r],i,a)=>{let o=`${String.fromCharCode(97+e.pieces++)}_`,{code:s,values:c,files:l}=X(t,i,o,p),{samplers:u,reads:d}=C(t,t.definition.reads,o,a);return e.code+=`uniform float ${o}${n};${u}${s}
`,Object.assign(e.values,c,{[o+n]:r}),Object.assign(e.reads,d,l),o},g=(e,t)=>{f(`${e.code}${t?``:V}
      void main() {
        vec2 ${e.at} = gl_FragCoord.xy / uSize;
        ${e.moves}${e.body}
        result = ${t?`color`:`present(color)`};
      }`,{values:e.values,reads:e.reads,...t&&{output:t}})};m(i);let _=(e=``,t=``,n={})=>({pieces:0,code:e,body:t,reads:n,moves:``,at:`uv`,values:{}}),v=_(),y=o(e.background.brightness??100,0,200)/100,b=h(v,i,[`brightness`,y],e.background.definition.glsl);v.body=`vec4 color = ${b}background(uv); color.rgb *= ${b}brightness;`;let x=0;for(let e of a){let{definition:n}=e,{label:r,passes:i=[],move:a,glsl:s}=n,c;if(!a&&!s)throw Error(`${r} has neither \`move\` nor \`glsl\`.`);(!t||[n,...i].some(K))&&(c=`picture${x++%2}`,g(v,c),v=_(`uniform sampler2D uPicture;`,`vec4 color = texture(uPicture, uv);`,{uPicture:c})),m(e,c);let[l,u]=[a,s].map(t=>typeof t==`function`?t(e.values):t),d=`${l??``}
${u??``}`,f=h(v,e,[`mix`,o(e.mix,0,1)],d,c);if(l){let e=`${f}uv`,t=`${f}move(${e})`;v.moves=`vec2 ${v.at} = mirror(${J(l)?t:`mix(${e}, ${t}, ${f}mix)`});${v.moves}`,v.at=e}if(u){let e=`${f}effect(color, ${v.at})`;v.body+=`color = ${J(u)?e:`mix(color, ${e}, ${f}mix)`};`}}return g(v),{shaders:s,passes:c,loop:e.loop??G(i)??e.background.definition.loop,still:e.still??e.background.definition.still,...Object.keys(u).length&&{media:u},...e.background.definition.clock?.(i.values)&&{clock:!0},settle:[i,...a].reduce((e,{definition:t,values:n})=>e+(t.settle?.(n)??0),0)};function S(e,t){return e===i?`${e.id}/${t}`:`${i.id}/${e.id}/${t}`}function C(e,t={},n,r){let i={},a=``;for(let[o,s]of Object.entries(t)){let t=e.definition.passes?.find(e=>e.name===s),c=s===`input`?r:t&&S(e,s);if(!c)throw Error(`${e.definition.label} reads "${s}", which does not exist.`);i[n+o]=c,a+=`uniform sampler2D ${n}${o};`,t?.memory&&(a+=`uniform float ${n}${o}Age;`)}return{samplers:a,reads:i}}}var G=({definition:e,values:t})=>Object.entries(e.controls).filter(([,{kind:e}])=>e===`media`).map(([e])=>t[e].seconds).find(Boolean),K=({reads:e={}})=>Object.values(e).includes(`input`),q=({definition:e},{reads:t={},memory:n},r)=>!n&&!/\bu(Phase|Pointer|Scroll|Value)\b/.test(r)&&Object.values(t).every(t=>e.passes.some(e=>e.name===t&&e.once)),J=e=>/\$mix\b/.test(e),Y=[`seed`,`mix`,`brightness`,`uv`,`main`,`background`,`move`,`effect`];function X(e,t,n,r){let{definition:o,values:s,seed:l}=e,u=typeof t==`string`?t:t(s),d={},f={},p=``,m=(e,t,r,i=``)=>{d[n+t]=r,p+=`uniform ${e} ${n}${t}${i};`};for(let[t,l]of Object.entries(o.controls)){if(Y.includes(t))throw Error(`"${t}" cannot be the name of a control.`);if(!RegExp(`\\$${t}(Size)?\\b`).test(u))continue;let o=s[t];if(l.kind===`number`)m(`float`,t,c(l,Number(o)));else if(l.kind===`color`)m(`vec3`,t,i(String(o)));else if(l.kind===`point`)m(`vec2`,t,o.map(e=>e/100));else if(l.kind===`media`){let i=n+t;f[i]=r(e,t,o);let a=o.src?`textureSize(${i}, 0)`:H.join();p+=`uniform sampler2D ${i};`,u.includes(`$${t}Size(`)&&(p+=`vec2 ${i}Size() { return vec2(${a}); }`)}else if(l.kind===`palette`){let e=a(o),r=e.length/4;m(`vec4`,`${t}Stops`,e,`[${r}]`),p+=`vec3 ${n}${t}(float at) {
        vec4 last = ${n}${t}Stops[0];
        vec3 lab = last.xyz;
        for (int i = 1; i < ${r}; i++) {
          vec4 stop = ${n}${t}Stops[i];
          lab = mix(lab, stop.xyz, clamp((at - last.w) / max(stop.w - last.w, 1e-4), 0., 1.));
          last = stop;
        }
        return fromOklab(lab);
      }`}else throw Error(`"${t}" is a choice: read it in a function, \`glsl: ({ ${t} }) => …\`.`)}return/\$seed\(/.test(u)&&(m(`float`,`seedValue`,l),p+=`uint ${n}seed(int channel) {
      return hash(uvec2(${n}seedValue, channel));
    }`),{code:`${p}${u.replaceAll(`$`,n)}`,values:d,files:f}}function Z(e,t){return(n={})=>({name:e,options:n,definition:()=>t,compose:Q})}function Q(e,t,n){let i=/* @__PURE__ */ new Map,a=n.map(({name:e,options:t,definition:n})=>{let a=n(),{variant:o,mix:c,...l}=t,u=r(a,o),d=i.get(e)??0;return i.set(e,d+1),{id:e+d,definition:a,values:s(a.controls,u.values,l),mix:c}}),o=e.passes.pop(),c=e.shaders.pop(),l=c.indexOf(`uniform float a_brightness;`),u=c.indexOf(`vec4 present(`);if(l<0||u<=l)throw Error(`The background has no final shader.`);let d=W({background:{id:`background`,seed:t,definition:{label:``,about:``,family:``,version:1,controls:{},variants:{},loop:e.loop,still:e.still,glsl:c.slice(l+27,u)}},effects:a}),f=d.passes.find(({values:e})=>`a_brightness`in e);f.values={...f.values,...o.values},f.reads={...f.reads,...o.reads};for(let t of d.passes){let n=d.shaders[t.shader];e.shaders.includes(n)||e.shaders.push(n),e.passes.push({...t,shader:e.shaders.indexOf(n)})}return e.settle+=d.settle,e}export{Z as makeEffect};