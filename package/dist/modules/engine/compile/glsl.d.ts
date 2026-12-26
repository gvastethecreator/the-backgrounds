/** Puts before `glsl` the library functions it calls, each one after those that it needs. */
export declare function withLibrary(glsl: string): string;
/** The last step of every scene: to sRGB, with a dither that stays still, so it does not flicker or break a loop. */
export declare const PRESENT = "vec4 present(vec4 color) {\n  // Light above 1 keeps its hue.\n  vec3 light = max(color.rgb / max(color.a, 1e-4), 0.);\n  light /= max(1., max(light.r, max(light.g, light.b)));\n  vec3 shown = mix(light * 12.92, 1.055 * pow(light, vec3(1. / 2.4)) - .055, step(.0031308, light));\n  uvec2 p = uvec2(gl_FragCoord.xy);\n  shown += (random1(hash(p)) - random1(hash(p + 8191u))) / 255.;\n  return vec4(clamp(shown, 0., 1.) * color.a, color.a);\n}\n";
/** Spaces next to `+` and `-` stay: `a - -b` needs them. */
export declare function minify(glsl: string): string;
