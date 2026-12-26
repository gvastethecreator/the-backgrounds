import { choice, color, defineBackground, main, media, percent, point, } from "../../engine/contract.js";
/** What is where the file is not: around it, or through it. */
const AROUND = {
    clear: "vec4(0.)",
    color: "vec4($color, 1.)",
    // The same file fills the picture, far out of focus and a little darker.
    blur: "vec4(vec3(.55), 1.) * haze($file, cover(uv, $fileSize(), $focus), .16)",
};
/** The file of the person, and nothing drawn over it. It never stretches. */
export default defineBackground({
    label: "Your Image",
    about: "Your own photo or video, framed to fill the page and drifting slowly.",
    family: "Yours",
    version: 1,
    loop: 20,
    still: 0,
    controls: {
        file: main(media("Image or video")),
        fit: main(choice("Fit", { cover: "Fill", contain: "Whole" }, "cover")),
        focus: point("Focus", 50, 50),
        zoom: percent("Zoom", 100, 300, 100),
        drift: main(percent("Drift", 40)),
        around: choice("Behind", { clear: "Nothing", blur: "Itself, blurred", color: "Color" }, "clear"),
        color: color("Color", "#ece6dc"),
        pointer: percent("Pointer", 0),
    },
    variants: {
        fill: { label: "Slow Drift", tone: "dark", values: {} },
        close: { label: "Close-up", tone: "dark", values: { focus: [68, 42], zoom: 190, drift: 60 } },
        haze: { label: "On Its Own Haze", tone: "dark", values: { fit: "contain", around: "blur", drift: 20 } },
        print: { label: "On Paper", tone: "light", values: { fit: "contain", around: "color", drift: 20 } },
    },
    glsl: ({ fit, around }) => `vec4 $background(vec2 uv) {
    vec2 at = ${fit}($focus + (uv - $focus) / $zoom, $fileSize(), $focus);
    // A little closer, to have room for moving without leaving the file.
    float turn = 6.2831853 * uPhase, room = .12 * $drift + .08 * $pointer;
    vec2 center = mix(.5 + .5 * vec2(cos(turn), sin(turn)), uPointer.xy, $pointer * uPointer.z);
    vec4 light = texture($file, center + (at - center) / (1. + room))${fit === "contain" ? " * within(at)" : ""};
    return light + ${AROUND[around]} * (1. - light.a);
  }`,
});
