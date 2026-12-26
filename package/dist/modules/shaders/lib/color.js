// OKLab: Björn Ottosson, 2020, https://bottosson.github.io/posts/oklab/ (public domain, also MIT).
export const COLOR = {
    luma: `float luma(vec3 light) { return dot(light, vec3(.2126, .7152, .0722)); }`,
    toOklab: `vec3 toOklab(vec3 light) {
    vec3 cones = pow(max(light * mat3(
      .4122214708, .5363325363, .0514459929,
      .2119034982, .6806995451, .1073969566,
      .0883024619, .2817188376, .6299787005), 0.), vec3(1. / 3.));
    return cones * mat3(
      .2104542553, .793617785, -.0040720468,
      1.9779984951, -2.428592205, .4505937099,
      .0259040371, .7827717662, -.808675766);
  }`,
    fromOklab: `vec3 fromOklab(vec3 lab) {
    vec3 cones = lab * mat3(
      1., .3963377774, .2158037573,
      1., -.1055613458, -.0638541728,
      1., -.0894841775, -1.291485548);
    return max(cones * cones * cones * mat3(
      4.0767416621, -3.3077115913, .2309699292,
      -1.2684380046, 2.6097574011, -.3413193965,
      -.0041960863, -.7034186147, 1.707614701), 0.);
  }`,
    /** Two linear colors mixed as the eye does: no gray or dark band half way. */
    mixOklab: `vec3 mixOklab(vec3 a, vec3 b, float amount) {
    return fromOklab(mix(toOklab(a), toOklab(b), amount));
  }`,
};
