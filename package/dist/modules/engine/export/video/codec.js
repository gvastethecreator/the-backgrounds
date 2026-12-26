import { Quality as Rate, getFirstEncodableVideoCodec } from "mediabunny";
/** From what every player opens to what only some do. */
const CODECS = {
    mp4: ["avc", "av1", "hevc"],
    webm: ["vp9", "av1"],
};
/** Fine grain is the hardest thing to compress: the usual quality of a film would turn it into porridge. */
export const QUALITIES = {
    low: new Rate("medium"),
    medium: new Rate("high"),
    high: new Rate("very-high"),
};
export const findCodec = async (format, width, height, frameRate) => (await getFirstEncodableVideoCodec(CODECS[format], {
    width,
    height,
    frameRate,
}));
