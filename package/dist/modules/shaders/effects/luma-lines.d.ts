/**
 * The picture as a land of lines, where its light is the height.
 *
 * The idea is the image synthesizer of Steve Rutt and Bill Etra (1973), which moved the beam of a tube up with the light of a
 * video. A tube cannot hide a line behind another: here each pixel asks the lines from the nearest to the farthest, and the
 * first one whose body reaches it wins.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
