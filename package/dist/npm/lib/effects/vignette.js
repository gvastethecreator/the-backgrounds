import{a,l as t,n,o,s as i,u as e}from"../contract.js";var r=a({label:`Vignette`,about:`The edges fade to a color, so the eye stays in the middle.`,version:2,place:`finish`,cost:`light`,controls:{amount:o(i(`Amount`,{min:0,max:1,default:.45})),size:t(`Size`,45),softness:t(`Softness`,70,100,5),roundness:i(`Roundness`,{min:0,max:1,default:.3}),center:e(`Center`,50,50),color:o(n(`Color`,`#000000`))},variants:{lens:{label:`Lens Falloff`,values:{}},spotlight:{label:`Spotlight`,values:{amount:.94,size:10,softness:45,roundness:1,center:[64,54]}},white:{label:`White Fade`,tone:`light`,values:{amount:1,size:30,softness:80,color:`#ffffff`}}},glsl:`vec4 $effect(vec4 color, vec2 uv) {
    // An oval that touches the edges, or a circle. Both measure 1.414 from the middle to a corner.
    vec2 unit = 2. * mix(vec2(1.), uFrame / length(uFrame) * 1.4142136, $roundness);
    float corner = length(max($center, 1. - $center) * unit);
    float past = max(length((uv - $center) * unit) - $size, 0.) / (corner - $size);
    // The fourth power of the cosine, which is how a lens darkens.
    vec2 fall = 1. + vec2(past * past, 1.) / (1.44 * $softness * $softness);
    vec2 loss = 1. - 1. / (fall * fall);
    return mix(color, vec4($color * color.a, color.a), $amount * loss.x / loss.y);
  }`});export{r as default};