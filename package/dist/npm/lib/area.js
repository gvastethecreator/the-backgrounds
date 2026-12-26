var e={areaFade:`float areaFade(float past, float softness) {
    float at = clamp(1. - past / softness, 0., 1.);
    return at * at * at * (at * (at * 6. - 15.) + 10.);
  }`},t={full:`-1.`,left:`uv.x * uFrame.x - $size - $bulge(uv.y)`,right:`(1. - uv.x) * uFrame.x - $size - $bulge(uv.y)`,top:`(1. - uv.y) * uFrame.y - $size - $bulge(uv.x)`,bottom:`uv.y * uFrame.y - $size - $bulge(uv.x)`,page:`(-log(exp(8. * ($size - uv.x * uFrame.x)) + exp(16. * (.17 - (1. - uv.y) * uFrame.y))) / 8.)`,center:`(length((uv - $center) * sqrt(uFrame)) - .5 * $size)`,edges:`(.5 * $size - length((uv - $center) * sqrt(uFrame)))`},n=e=>`float $bulge(float along) { return .3 * $softness * sin(3.1415927 * along); }
  float $here(vec2 uv) { return areaFade(${t[e]}, $softness); }`;export{n,e as t};