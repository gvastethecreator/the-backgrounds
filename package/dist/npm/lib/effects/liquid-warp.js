import{a,i,l,o,r,s,t}from"../contract.js";var e={swell:`.3`,heat:`.4`,melt:`4.`},c={swell:`
    vec2 q = p / $scale;
    return (stir(q, .7 * most / $scale, 2 * int($detail), $seed(1), turn, uTexel / $scale) - q) * $scale;`,heat:`
    vec2 q = p / $scale * vec2(1., .45), sum = vec2(0.);
    for (int i = 0; i < 2; i++) {
      float at = fract($speed * uPhase + .5 * float(i));
      sum += sin(3.1415927 * at) * fbm2(q + vec2(17. * float(i), -2.5 * at), int($detail), .5, $seed(2), turn, uTexel / $scale);
    }
    return 2. * most * sum * vec2(1., .5);`,melt:`
    float fall = .5 - p.y / uFrame.y;
    vec2 weight = fbm2(p / $scale * vec2(1., .22), int($detail), .4, $seed(3), turn, uTexel / $scale);
    float drop = ramp(weight.x, -.3, .4);
    return vec2(.5 * weight.y * most, 2. * most * drop) * fall;`},n=a({label:`Liquid Warp`,about:`The picture moves as a liquid: a slow swell, the air over a hot road or paint that melts.`,version:2,place:`warp`,cost:`light`,controls:{flow:o(t(`Flow`,{swell:`Swell`,heat:`Heat`,melt:`Melt`},`swell`)),amount:o(s(`Amount`,{min:0,max:40,default:8,unit:`%`,step:.1})),scale:l(`Scale`,70,200,5),speed:i(`Speed`,1),detail:r(`Detail`,1,1,3)},variants:{swell:{label:`Slow Swell`,values:{}},heat:{label:`Heat`,values:{flow:`heat`,amount:3,scale:11,speed:4}},melt:{label:`Melt`,values:{flow:`melt`,amount:36,scale:24}}},move:({flow:a})=>`vec2 $way(vec2 p, float most) {
    float turn = 6.2831853 * $speed * uPhase;${c[a]}
  }
  vec2 $move(vec2 uv) {
    float most = $amount / (1. + $amount / (${e[a]} * $scale));
    // Still at the edge, and slowly less before it, so that it has nothing to bring from outside nor to squeeze.
    vec2 room = min(uv, 1. - uv) * uFrame / (4. * most + 1e-4);${a===`melt`?`room.y = 1.;`:``}
    return uv + $way(centered(uv), most) * smoothstep(0., 1., room) / uFrame;
  }`});export{n as default};