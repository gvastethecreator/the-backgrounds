var e={shrink:`vec4 shrink(sampler2D from, vec2 uv) {
    vec2 x = vec2(1. / float(textureSize(from, 0).x), 0.), y = vec2(0., 1. / float(textureSize(from, 0).y));
    return texture(from, uv) * .125
      + (texture(from, uv - 2. * x + 2. * y) + texture(from, uv + 2. * x + 2. * y)
        + texture(from, uv - 2. * x - 2. * y) + texture(from, uv + 2. * x - 2. * y)) * .03125
      + (texture(from, uv + 2. * y) + texture(from, uv - 2. * x)
        + texture(from, uv + 2. * x) + texture(from, uv - 2. * y)) * .0625
      + (texture(from, uv - x + y) + texture(from, uv + x + y)
        + texture(from, uv - x - y) + texture(from, uv + x - y)) * .125;
  }`,spread:`vec4 spread(sampler2D from, vec2 uv) {
    vec2 x = vec2(1. / float(textureSize(from, 0).x), 0.), y = vec2(0., 1. / float(textureSize(from, 0).y));
    return (texture(from, uv) * 4.
      + (texture(from, uv + y) + texture(from, uv - x) + texture(from, uv + x) + texture(from, uv - y)) * 2.
      + texture(from, uv - x + y) + texture(from, uv + x + y)
      + texture(from, uv - x - y) + texture(from, uv + x - y)) / 16.;
  }`},t=[540,270,135,68,34,17];function n({levels:e,first:n}){return t.slice(0,e).map((e,t)=>t?{name:`down${t}`,size:e,reads:{from:`down${t-1}`},glsl:`vec4 $main(vec2 uv) { return shrink($from, uv); }`}:{name:`down0`,size:e,reads:{picture:`input`},glsl:n})}function r({levels:e,first:r,wide:i}){let a=e-1,o=t.slice(0,a).map((e,t)=>({name:`up${t}`,size:e,reads:{wide:t===a-1?`down${a}`:`up${t+1}`,fine:`down${t}`},glsl:`vec4 $main(vec2 uv) { return mix(texture($fine, uv), spread($wide, uv), ${i}); }`}));return[...n({levels:e,first:r}),...o.reverse()]}var i=Object.fromEntries(t.map((e,t)=>[`size${t}`,`down${t}`])),a=`
vec4 $sized(int i, vec2 uv) {
  return i < 1 ? spread($size0, uv) : i < 2 ? spread($size1, uv) : i < 3 ? spread($size2, uv)
    : i < 4 ? spread($size3, uv) : i < 5 ? spread($size4, uv) : spread($size5, uv);
}
vec4 $softened(vec2 uv, float radius) {
  // Each size blurs twice as much as the one before, and the first one .004.
  float at = clamp(log2(radius / .004), 0., 5.);
  int i = int(min(at, 4.));
  return mix($sized(i, uv), $sized(i + 1, uv), at - float(i));
}`;export{n as a,r as i,i as n,a as r,e as t};