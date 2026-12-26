import { LIBRARY } from "../../shaders/lib/index.js";
/** Puts before `glsl` the library functions it calls, each one after those that it needs. */
export function withLibrary(glsl) {
    const added = new Map();
    const visit = (code) => {
        for (const [name, source] of Object.entries(LIBRARY)) {
            if (added.has(name) || !new RegExp(`\\b${name}\\(`).test(code))
                continue;
            if (source === code)
                continue;
            visit(source);
            added.set(name, source);
        }
    };
    visit(glsl);
    return [...added.values(), glsl].join("\n");
}
/** The last step of every scene: to sRGB, with a dither that stays still, so it does not flicker or break a loop. */
export const PRESENT = `vec4 present(vec4 color) {
  // Light above 1 keeps its hue.
  vec3 light = max(color.rgb / max(color.a, 1e-4), 0.);
  light /= max(1., max(light.r, max(light.g, light.b)));
  vec3 shown = mix(light * 12.92, 1.055 * pow(light, vec3(1. / 2.4)) - .055, step(.0031308, light));
  uvec2 p = uvec2(gl_FragCoord.xy);
  shown += (random1(hash(p)) - random1(hash(p + 8191u))) / 255.;
  return vec4(clamp(shown, 0., 1.) * color.a, color.a);
}
`;
/** Spaces next to `+` and `-` stay: `a - -b` needs them. */
export function minify(glsl) {
    return glsl
        .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")
        .replace(/\s+/g, " ")
        .replace(/ ?([{}();,=*/<>?:&|^]) ?/g, "$1")
        .trim();
}
