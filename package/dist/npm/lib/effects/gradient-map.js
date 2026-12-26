import{a,c as i,o as n,s as r,t}from"../contract.js";var e=a({label:`Gradient Map`,about:`Repaints everything with the colors of a palette, from dark to light, as in a duotone.`,version:1,place:`color`,cost:`light`,controls:{colors:n(i(`Colors`,[[0,`#1d1a5e`],[1,`#ffd9c7`]])),shift:n(r(`Shift`,{min:-1,max:1,default:0})),contrast:r(`Contrast`,{min:.5,max:2,default:1}),keepLight:r(`Keep light`,{min:0,max:1,default:0}),keepColor:r(`Keep color`,{min:0,max:1,default:0}),order:t(`Order`,{forward:`Dark to light`,reverse:`Light to dark`},`forward`)},variants:{inks:{label:`Two Inks`,values:{shift:-.3,contrast:1.6}},ramp:{label:`Brand Ramp`,values:{shift:-.15,contrast:1.35,colors:[[0,`#12092e`],[.35,`#5b1fd1`],[.68,`#ff4d6d`],[1,`#ffe9a8`]]}},tinted:{label:`Tinted`,values:{keepLight:.6,keepColor:.5,colors:[[0,`#062a30`],[.5,`#1f9e94`],[1,`#f4f1d8`]]}}},glsl:({order:a})=>`vec4 $effect(vec4 color, vec2 uv) {
    vec3 light = color.rgb / max(color.a, 1e-4);
    light /= max(1., max(light.r, max(light.g, light.b)));
    vec3 own = toOklab(light);
    // Both bend the scale and leave its ends: no tone is lost.
    float at = pow(clamp(own.x, 0., 1.), exp2(-2. * $shift));
    float up = pow(at, $contrast), down = pow(1. - at, $contrast);
    at = up / (up + down);
    vec3 paint = toOklab($colors(${a===`reverse`?`1. - at`:`at`}));
    return vec4(fromOklab(mix(paint, own, vec3($keepLight, vec2($keepColor)))) * color.a, color.a);
  }`});export{e as default};