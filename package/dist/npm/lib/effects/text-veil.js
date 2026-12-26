import{a,l,o,s,t,u}from"../contract.js";import{n}from"../area.js";import{a as i,n as c,r}from"../pyramid.js";var e={area:o(t(`Area`,{left:`Left`,right:`Right`,top:`Top`,bottom:`Bottom`,center:`Around a point`,page:`Menu and left`,full:`Everything`},`left`)),center:u(`Center`,50,50),size:l(`Size`,90,200,0),softness:l(`Softness`,80,200,5),darken:o(s(`Darken`,{min:-1,max:1,default:.6})),flatten:s(`Flatten`,{min:0,max:1,default:.5}),blur:s(`Blur`,{min:0,max:12,default:0,unit:`%`,step:.1})},d=a({label:`Text Veil`,about:`Calms and dims the part behind a text, or lightens it, until the words can be read.`,version:1,place:`finish`,cost:`medium`,controls:e,variants:{shade:{label:`Shade`,tone:`dark`,values:{}},milk:{label:`Milk`,values:{darken:-.8,softness:120,flatten:.6}},frost:{label:`Frost`,tone:`dark`,values:{area:`center`,size:80,softness:80,darken:.55,flatten:.3,blur:5}}},passes:[...i({levels:6,first:`vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }`}),{name:`soft`,size:540,reads:c,glsl:({area:a})=>`${n(a)}${r}
      vec4 $main(vec2 uv) { return $softened(uv, $blur * $here(uv)); }`}],reads:{soft:`soft`,wide:`down4`,scene:`down5`},glsl:({area:a})=>`${n(a)}
  /**
   * Brings an amount of light, or of darkness, under the most allowed. What is broad comes down whole and keeps its drawing;
   * then only what still stands out bends.
   */
  float $press(float much, float around, float most) {
    float goal = most * (.94 + .06 * most);
    float share = 1. / sqrt(1. + around * around * (1. / (goal * goal) - 1.));
    much *= share;
    return much / sqrt(sqrt(1. + pow(much, 4.) * max(1. / pow(most, 4.) - 1. / pow(share, 4.), 0.)));
  }
  vec4 $effect(vec4 color, vec2 uv) {
    float area = $here(uv);
    if (area <= 0.) return color;
    if ($blur > 0.) color = mix(color, spread($soft, uv), ramp($blur * area, 0., .006));

    // What the last step would show, because that is what the text will have behind.
    vec3 light = color.rgb / max(color.a, 1e-4);
    light /= max(1., max(light.r, max(light.g, light.b)));
    vec4 around = spread($wide, uv);
    vec3 wide = min(around.rgb / max(around.a, 1e-4), 1.);
    // Small sparks sink into the light around them, and the large light stays.
    light = mixOklab(light, wide, .85 * $flatten * area);

    // The color of the whole scene around, also where it is almost black.
    vec4 far = texture($scene, uv) * .3 + texture($scene, mix(uv, vec2(.25), .5)) * .175
      + texture($scene, mix(uv, vec2(.75), .5)) * .175 + texture($scene, mix(uv, vec2(.25, .75), .5)) * .175
      + texture($scene, mix(uv, vec2(.75, .25), .5)) * .175;
    vec3 scene = far.rgb + .002;

    float bright = luma(light), contrast = pow(21., abs($darken) * area);
    if ($darken > 0.) {
      float wanted = $press(bright, luma(wide), max(1.05 / contrast - .05, 1e-3)), left = wanted / max(bright, 1e-4);
      float white = min(light.r, min(light.g, light.b)) / max(max(light.r, max(light.g, light.b)), 1e-4);
      // Less light and more color, as in a real shadow: white takes the one of the scene and not gray.
      vec3 lab = toOklab(light * left), own = toOklab(scene * wanted / luma(scene));
      lab.yz *= 1. + 2.5 * (1. - left) / (1. + 17. * length(lab.yz));
      own.yz *= 1. + 2.5 / (1. + 17. * length(own.yz));
      lab.yz = mix(lab.yz, own.yz, .9 * (1. - left) * min(1.3 * white, 1.));
      light = fromOklab(lab);
      light *= wanted / max(luma(light), 1e-4);
    } else {
      float wanted = 1. - $press(1. - bright, 1. - luma(wide), max(1.05 - .05 * contrast, 1e-3));
      // Fog as full of the color of the scene as its lightness allows, never plain gray.
      vec3 fog = scene / max(scene.r, max(scene.g, scene.b));
      fog = mix(vec3(1.), fog, min(.6 * (1. - wanted) / max(1. - luma(fog), 1e-3), .8));
      light = mix(light, fog, clamp((wanted - bright) / max(luma(fog) - bright, 1e-4), 0., 1.));
    }
    return vec4(light * color.a, color.a);
  }`});export{d as default};