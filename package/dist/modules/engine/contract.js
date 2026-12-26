/** Where an effect enters a stack that already has others, from first to last. */
export const PLACES = [
    "warp", "color", "memory", "focus", "light", "style", "optics", "finish",
];
// Each file is checked against its own controls; whoever holds many of them sees the general type.
export const defineBackground = (definition) => definition;
export const defineEffect = (definition) => definition;
/** Marks a control as one of the main ones: `strength: main(percent("Strength", 80))`. */
export const main = (control) => ({ ...control, main: true });
/** Units that change on their way to the shader: `%` is a fraction, `°` radians. */
export const number = (label, options) => ({
    kind: "number",
    label,
    unit: "",
    step: 0.01,
    animatable: true,
    cycles: false,
    ...options,
});
/** 0 to 100 for the person, 0 to 1 in the shader. */
export const percent = (label, value, max = 100, min = 0) => number(label, { min, max, default: value, unit: "%", step: 1 });
/** A whole number of things. */
export const count = (label, value, min, max) => number(label, { min, max, default: value, step: 1, animatable: false });
/** Whole turns per loop: 0 stands still. */
export const cycles = (label, value, max = 4) => ({
    ...count(label, value, 0, max),
    unit: "cycles per loop",
    cycles: true,
});
export const choice = (label, options, value) => ({
    kind: "choice",
    label,
    options,
    default: value,
    animatable: false,
});
export const palette = (label, stops) => ({
    kind: "palette",
    label,
    default: stops,
    animatable: true,
});
export const color = (label, value) => ({
    kind: "color",
    label,
    default: value,
    animatable: true,
});
/** Where something is, in percent from the lower left corner: `point("Core", 68, 52)`. */
export const point = (label, x, y) => ({
    kind: "point",
    label,
    default: [x, y],
    animatable: true,
});
/** A file that the person brings: `media("Image or video")`. */
export const media = (label) => ({
    kind: "media",
    label,
    default: { src: "" },
    animatable: false,
});
