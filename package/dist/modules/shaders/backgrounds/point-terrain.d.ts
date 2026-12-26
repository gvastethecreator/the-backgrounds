/**
 * Hills of dots seen from above them. The hills are worked out once in a small picture of the ground, which
 * has more room for what is near, and the look walks over it. Where it passes close to the top of a hill, that
 * top is also drawn, as much as it covers of the pixel, so no hill ends in stairs.
 *
 * Far away the dots are finer than the pixel. There the mean of what they cover is drawn instead: many
 * behind each other on a crest, few on a slope that looks at the eye.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
