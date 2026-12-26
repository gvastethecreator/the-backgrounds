import{a,l as t,n,o,s,u as e}from"../contract.js";var r={origin:e(`Origin`,85,100),length:o(t(`Length`,60,100,5)),strength:o(s(`Strength`,{min:0,max:2,default:.8})),threshold:s(`Threshold`,{min:0,max:1,default:.6}),shafts:t(`Shafts`,75),tint:n(`Tint`,`#ffffff`),tintAmount:s(`Tint amount`,{min:0,max:1,default:0})},i=(a,t,n,o=`texture($from, at)`)=>({name:a,size:270,reads:n,glsl:`vec4 $main(vec2 uv) {
    float whole = -log(1. - .97 * $length);
    vec4 sum = vec4(0.);
    float total = 0.;
    for (int i = 0; i < 8; i++) {
      float far = float(i) / ${t}., weight = exp(-2.2 * far);
      vec2 at = $origin + (uv - $origin) * exp(-far * whole);
      sum += weight * ${o};
      total += weight;
    }
    return sum / total;
  }`}),c=a({label:`Light Rays`,about:`Beams of light stretch from the bright areas, as the sun through mist.`,version:1,place:`light`,cost:`medium`,controls:r,variants:{through:{label:`Break Through`,tone:`dark`,values:{}},halo:{label:`Soft Halo`,tone:`dark`,values:{origin:[50,50],length:45,strength:1,threshold:.45,shafts:0}},beam:{label:`Side Beam`,tone:`dark`,values:{origin:[0,62],length:90,strength:1.8,shafts:85,tint:`#ffd9a0`,tintAmount:.35}}},passes:[{name:`small`,size:270,reads:{picture:`input`},glsl:`vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }`},{name:`level`,size:1,reads:{small:`small`},glsl:`vec4 $main(vec2 uv) { return meanLight($small, vec2(0.), vec2(1.)); }`},{name:`light`,size:270,reads:{small:`small`,level:`level`},glsl:`vec4 $main(vec2 uv) {
        vec3 light = texture($small, uv).rgb;
        float bright = luma(light), peak = max(light.r, max(light.g, light.b));
        // Only what stands out: on a white wall nothing is a lamp, and it would all turn to milk.
        float least = pow($threshold, 2.2), knee = .5 * least + 1e-4;
        float threshold = max(least, 1.4 * luma(texture($level, vec2(.5)).rgb));
        float soft = clamp(bright - threshold + knee, 0., 2. * knee);
        // Mist takes more of the color of a lamp than the eye does looking at it.
        light = peak * pow(light / max(peak, 1e-4), vec3(2.6));
        return vec4(light * max(soft * soft / (4. * knee), bright - threshold) / max(bright, 1e-4), 1.);
      }`},{name:`broad`,size:34,reads:{light:`light`},glsl:`vec4 $main(vec2 uv) { return meanLight($light, uv - .5 / uSize, uv + .5 / uSize); }`},i(`far`,8,{from:`light`,broad:`broad`},`mix(spread($broad, at), texture($from, at), $shafts)`),i(`near`,64,{from:`far`}),i(`rays`,512,{from:`near`})],reads:{rays:`rays`},glsl:`vec4 $effect(vec4 color, vec2 uv) {
    vec3 rays = spread($rays, uv).rgb;
    // The mist lets the light through in some directions more than in others, and that changes slowly.
    vec2 way = (uv - $origin) * uFrame;
    float far = length(way), turn = 6.2831853 * uPhase;
    vec2 to = way / max(far, 1e-4);
    float mist = noise2(to * 3.7, $seed(1), turn).x + .6 * noise2(to * 9.1 + 20., $seed(2), turn).x;
    rays *= mix(1., 2. * ramp(mist, -.4, .4), $shafts * ramp(far, 0., .3));

    // Mist is seen over the dark. What already shines keeps its color, and nothing burns out.
    float peak = max(color.r, max(color.g, color.b));
    rays *= mix(vec3(1.), $tint, $tintAmount) * $strength * 4. * (1. - .8 * min(peak, 1.));
    vec3 room = max(1., peak) - color.rgb;
    vec3 added = room * (1. - exp(-rays / max(room, 1e-4)));
    float cover = max(added.r, max(added.g, added.b));
    return vec4(color.rgb + added, color.a + cover * (1. - color.a));
  }`});export{c as default};