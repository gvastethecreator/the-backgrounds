/**
 * The sea from a few meters above it. The large waves are a relief: the look goes on until it meets one, so
 * a crest hides what is behind and stands out against the sky. Over them go the small ones, only as slope.
 *
 * Far away the waves are smaller than a pixel. They are not drawn, but how steep they were is kept, and it
 * makes the shine wider: that is the smooth path of light that the sun leaves up to the horizon.
 *
 * Crests are sharp and troughs wide, as in water that moves. The idea of keeping the lost slope comes from
 * Bruneton et al., "Real-time Realistic Ocean Lighting", 2010; the code is our own.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
