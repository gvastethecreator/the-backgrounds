import{a,n,o,s}from"../contract.js";import{i}from"../pyramid.js";var e=`
vec3 $bright(vec3 light) {
  float bright = luma(light);
  float threshold = pow($threshold, 2.2);
  float knee = max(threshold * $softness, 1e-4);
  float soft = clamp(bright - threshold + knee, 0., 2. * knee);
  return light * max(soft * soft / (4. * knee), bright - threshold) / max(bright, 1e-4);
}`,t=`${e}
vec4 $light(vec2 uv) {
  vec3 light = texture($picture, uv).rgb;
  return vec4($bright(light), min(luma(light), 1.));
}
vec4 $main(vec2 uv) {
  vec2 d = .25 / uSize, e = vec2(d.x, -d.y);
  return ($light(uv + d) + $light(uv - d) + $light(uv + e) + $light(uv - e)) * .25;
}`,r=a({label:`Bloom`,about:`Bright areas glow and spill their light around them.`,version:2,place:`light`,cost:`medium`,controls:{strength:o(s(`Strength`,{min:0,max:3,default:.8})),size:o(s(`Size`,{min:0,max:1,default:.6})),threshold:s(`Threshold`,{min:0,max:1,default:.5}),softness:s(`Softness`,{min:0,max:1,default:.5}),tint:n(`Tint`,`#ffffff`),tintAmount:s(`Tint amount`,{min:0,max:1,default:0})},variants:{soft:{label:`Soft glow`,values:{}},neon:{label:`Neon`,values:{strength:2.6,size:.4,threshold:.4,softness:.2}},halation:{label:`Halation`,values:{strength:2.2,size:.45,threshold:.45,tint:`#ff4a1c`,tintAmount:.9}}},passes:i({levels:6,first:t,wide:`.45 + .45 * $size`}),reads:{glow:`up0`,wide:`down5`},glsl:`${e}
  vec4 $effect(vec4 color, vec2 uv) {
    float around = min(spread($wide, uv).a, 1.);
    vec3 glow = max(texture($glow, uv).rgb - $bright(color.rgb) * ramp(around, .1, .4), 0.);
    glow *= (1. - around) * mix(vec3(1.), $tint, $tintAmount) * $strength * 4.;
    // Fills what is left up to white and slows down near it, so nothing burns out. The white of a light
    // above 1 is its strongest channel: up to 1, the others would stay behind and stain it.
    vec3 room = max(1., max(color.r, max(color.g, color.b))) - color.rgb;
    vec3 added = room * (1. - exp(-glow / max(room, 1e-4)));
    float cover = max(added.r, max(added.g, added.b));
    return vec4(color.rgb + added, color.a + cover * (1. - color.a));
  }`});export{r as default};