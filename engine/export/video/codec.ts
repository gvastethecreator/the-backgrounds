import { Quality as Rate, getFirstEncodableVideoCodec } from "mediabunny";
import type { Quality, VideoCodec } from "./record.ts";

/** From what every player opens to what only some do. */
const CODECS: Record<"mp4" | "webm", VideoCodec[]> = {
  mp4: ["avc", "av1", "hevc"],
  webm: ["vp9", "av1"],
};

/** Fine grain is the hardest thing to compress: the usual quality of a film would turn it into porridge. */
export const QUALITIES: Record<Quality, Rate> = {
  low: new Rate("medium"),
  medium: new Rate("high"),
  high: new Rate("very-high"),
};

export const findCodec = async (
  format: "mp4" | "webm",
  width: number,
  height: number,
  frameRate: number,
): Promise<VideoCodec | null> =>
  (await getFirstEncodableVideoCodec(CODECS[format], {
    width,
    height,
    frameRate,
  })) as VideoCodec | null;
