import{a,o as r,s as n,t}from"../contract.js";var i=a=>`
vec4 $past(vec2 uv) {
  vec2 texels = vec2(textureSize($history, 0));
  float unit = min(texels.x, texels.y);
  vec2 p = (uv - .5) * texels * exp2(-log2(1. + $zoom) * $historyAge);
  float turn = $spin * $historyAge;
  uv = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p / texels + .5;

  // Blurs a fixed amount per second. Below one texel the filter would blur more than asked,
  // so the samples stay one texel away and weigh less.
  float blur = .04 * $softness * unit;
  float spread = blur * blur * $historyAge / $length;
  float reach = max(1., 2. * sqrt(spread));
  float weight = spread / (2. * reach * reach);
  vec2 x = vec2(reach / texels.x, 0.), y = vec2(0., reach / texels.y);
  vec4 near = texture($history, uv - x) + texture($history, uv + x)
    + texture($history, uv - y) + texture($history, uv + y);
  return mix(texture($history, uv), near * .25, 4. * weight) * exp2(-$historyAge / $length);
}
vec4 $trail(vec4 color, vec2 uv) {
  vec4 past = $past(uv);
  ${a===`dark`?`return max(color, past);`:`// Towards light, what lasts is the shade.
  vec4 shade = max(vec4(color.a - color.rgb, color.a), vec4(past.a - past.rgb, past.a));
  return vec4(shade.a - shade.rgb, shade.a);`}
}`,e=a({label:`Trails`,about:`Whatever moves leaves an echo behind it that slowly fades.`,version:1,place:`memory`,cost:`medium`,controls:{length:r(n(`Length`,{unit:`s`,min:.02,max:2,default:.25})),zoom:r(n(`Zoom`,{unit:`%/s`,min:-50,max:50,default:8,step:1})),spin:n(`Spin`,{unit:`°/s`,min:-90,max:90,default:0,step:1}),softness:n(`Softness`,{min:0,max:1,default:.3}),fade:t(`Fade to`,{dark:`Dark`,light:`Light`},`dark`)},variants:{light:{label:`Light trails`,values:{}},motion:{label:`Motion blur`,values:{length:.08,zoom:0,softness:.1}},tunnel:{label:`Echo tunnel`,values:{length:.7,zoom:40,spin:30,softness:.1}},ink:{label:`Ink on paper`,tone:`light`,values:{length:.6,zoom:0,softness:.6,fade:`light`}}},passes:[{name:`history`,memory:`frame`,reads:{picture:`input`,history:`history`},glsl:({fade:a})=>`${i(a)}
      vec4 $main(vec2 uv) { return $trail(texture($picture, uv), uv); }`}],reads:{history:`history`},glsl:({fade:a})=>`${i(a)}
  vec4 $effect(vec4 color, vec2 uv) { return $trail(color, uv); }`,settle:({length:a})=>8*a});export{e as default};