import{a,n,o,s,t}from"../contract.js";import{i}from"../pyramid.js";var e={color:`return light;`,mono:`
    vec3 tint = max($tint, .02);
    float bright = luma(light), most = luma(tint);
    if (bright <= most) return tint * bright / most;
    tint = pow(tint, vec3(1. - min((bright - most) / max(1. - most, 1e-4), 1.)));
    return tint * bright / luma(tint);`},r={line:o(s(`Line size`,{min:2,max:12,default:4,unit:`px`,step:1})),scanlines:o(s(`Scanlines`,{min:0,max:1,default:.5})),phosphor:s(`Phosphor`,{min:0,max:1,default:.3}),glow:s(`Glow`,{min:0,max:1,default:.4}),curvature:s(`Curvature`,{min:0,max:1,default:.15}),frame:t(`Frame`,{no:`No`,yes:`Yes`},`no`),screen:t(`Screen`,{color:`Full color`,mono:`One color`},`color`),tint:n(`Phosphor color`,`#ffb000`)},c=a({label:`CRT`,about:`An old television or monitor: glowing lines, colored phosphor and a curved glass.`,version:1,place:`optics`,cost:`medium`,controls:r,variants:{studio:{label:`Studio Monitor`,values:{}},arcade:{label:`Arcade`,values:{line:8,scanlines:1,phosphor:.9,glow:.8,curvature:.3}},mono:{label:`Mono Phosphor`,values:{line:5,scanlines:.9,phosphor:.2,glow:.7,curvature:.25,screen:`mono`}}},passes:[...i({levels:5,first:`vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }`,wide:`.6`}),{name:`signal`,cell:({line:a})=>[a/2,a],reads:{picture:`input`},glsl:`vec4 $main(vec2 uv) {
        vec2 cell = vec2(.5, 1.) * $line, corner = floor(uv * uSize);
        return meanLight($picture, cellUv(corner, cell, uSize), cellUv(corner + 1., cell, uSize));
      }`}],reads:{picture:`input`,signal:`signal`,halo:`up0`},glsl:({screen:a,frame:n})=>`
  vec3 $paint(vec3 light) { ${e[a]} }
  /** Of a beam, in lines. The light in its middle, what it has over its width, never passes white. */
  vec3 $width(vec3 light, float amount) {
    light = min(light, 1.);
    return mix(vec3(1.), .5 + .5 * light * light, amount);
  }
  /** The light of a beam up to \`at\`, from its middle and in lines. It adds up to 1, and beams of width 1 to a flat light. */
  vec3 $beam(vec3 at, vec3 width) {
    at = clamp(at / width, -1., 1.);
    return .5 * at + .1591549 * sin(3.1415927 * at);
  }
  vec4 $effect(vec4 color, vec2 uv) {
    vec2 p = centered(uv);
    float bend = .35 * $curvature * $mix, square = dot(p, p);
    ${n===`yes`?`// Made smaller, to show the frame.
    float zoom = mix(1., .95, $mix) * (1. + .25 * bend);`:`// Enlarged until the corners of the glass are those of the picture.
    float zoom = 1. + .25 * bend * dot(uFrame, uFrame);`}
    vec2 at = p * (1. + bend * square) / zoom, seen = at / uFrame + .5;

    // How many lines one pixel covers.
    float covers = uTexel / ($line * uPx) * length(vec2(2. * bend * p.x * p.y, 1. + bend * square + 2. * bend * p.y * p.y)) / zoom;
    vec2 cell = vec2(.5, 1.) * $line, count = vec2(textureSize($signal, 0)), place = cellPlace(seen, cell, count);
    float deep = $mix * ramp(covers, .5, .37), row = floor(place.y);
    vec4 plain = texture($picture, seen);
    plain.rgb = $paint(plain.rgb);
    vec4 sum = vec4(0., 0., 0., plain.a);
    for (int i = -1; i < 2; i++) {
      float line = row + float(i) + .5, to = place.y - line;
      vec3 light = $paint(texture($signal, vec2(place.x, line) / count).rgb);
      vec3 width = $width(light, $scanlines * deep);
      sum.rgb += light * ($beam(vec3(to + .5 * covers), width) - $beam(vec3(to - .5 * covers), width)) / covers;
    }
    vec4 result = mix(plain, sum, deep);

    // Three stripes of phosphor, straight, for them not to beat with the pixels. Never above white.
    float triad = max(3., round(.75 * $line)) * uPx, fits = ramp(uTexel / triad, .5, .36), wave = 3.1415927 * uTexel / triad;
    vec3 stripe = cos(6.2831853 * (p.x / triad - ${a===`mono`?`vec3(.5)`:`vec3(0., 1., 2.) / 3.`}));
    vec3 room = clamp($width(plain.rgb, $scanlines * deep) / max(plain.rgb, 1e-3) - 1., 0., 1.);
    result.rgb *= 1. + min(room, $phosphor * $mix * fits) * stripe * sin(wave) / wave;

    // The glass spreads some of the light, which also fills the dark between the lines.
    vec4 around = spread($halo, seen);
    result.rgb = mix(result.rgb, $paint(around.rgb), .45 * $glow * $mix);
    ${n===`yes`?`vec2 side = abs(at) - .5 * uFrame + .05;
    float beyond = length(max(side, 0.)) + min(max(side.x, side.y), 0.) - .05;
    vec4 back = spread($halo, mirror(seen));
    vec4 bezel = vec4(.003 + .1 * back.rgb * exp(-max(beyond, 0.) * 40.), 1.);
    result = mix(bezel, result, edge(-beyond, uTexel));`:``}
    return result;
  }`});export{c as default};