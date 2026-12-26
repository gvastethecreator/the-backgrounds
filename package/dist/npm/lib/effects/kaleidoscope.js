import{a,o,r,s,t,u as e}from"../contract.js";var i={tiles:`
    float size = 1.1547005 / $segments;
    vec2 q = p / size + vec2(.5, .2886751);
    q = vec2(q.x - q.y * .5773503, q.y * 1.1547005);
    vec2 cell = floor(q), f = q - cell;
    vec3 near = vec3(1. - f.x - f.y, f);
    if (near.x < 0.) near = vec3(-near.x, 1. - f.yx);
    float kind = mod(cell.x - cell.y, 3.);
    near = kind < .5 ? near : kind < 1.5 ? near.zxy : near.yzx;
    return (vec2(near.y + .5 * near.z, .8660254 * near.z) - vec2(.5, .2886751)) * size;`,rosette:`
    float wedge = 6.2831853 / $segments, angle = atan(p.x, p.y + 1e-6);
    angle = abs(mod(angle + .5 * wedge, wedge) - .5 * wedge);
    return length(p) * vec2(sin(angle), cos(angle));`,mirror:`
    // As wide as the screen is that way. With an odd number, one of them is in the middle.
    float width = dot(abs(vec2(cos($rotation), sin($rotation))), uFrame) / $segments;
    float x = p.x + .5 * width * mod($segments, 2.);
    return vec2(width - abs(mod(x, 2. * width) - width) - .5 * width * mod($segments, 2.), p.y);`},n=a({label:`Kaleidoscope`,about:`Mirrors that repeat a piece of the picture: as triangles, as a flower or as two equal halves.`,version:1,place:`warp`,cost:`light`,controls:{drawing:o(t(`Drawing`,{tiles:`Triangles`,rosette:`Rosette`,mirror:`Mirror`},`tiles`)),segments:o(r(`Segments`,3,2,16)),rotation:s(`Rotation`,{min:-180,max:180,default:0,unit:`°`,step:1}),zoom:s(`Zoom`,{min:.5,max:3,default:.7}),center:e(`Center`,66,42)},variants:{tiles:{label:`Triangle Tiles`,values:{}},rosette:{label:`Rosette`,values:{drawing:`rosette`,segments:8,zoom:1,center:[60,42]}},half:{label:`Half Mirror`,values:{drawing:`mirror`,segments:2,zoom:1,center:[50,50]}}},move:({drawing:a})=>`vec2 $fold(vec2 p) {${i[a]}
  }
  vec2 $move(vec2 uv) {
    // The mirrors turn, and the picture behind them stays.
    mat2 turn = mat2(cos($rotation), sin($rotation), -sin($rotation), cos($rotation));
    return $center + turn * $fold((uv - $center) * uFrame * turn) / $zoom / uFrame;
  }`});export{n as default};