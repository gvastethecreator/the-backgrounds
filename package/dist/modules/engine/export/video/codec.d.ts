import { Quality as Rate } from "mediabunny";
import type { Quality, VideoCodec } from "./record.js";
/** Fine grain is the hardest thing to compress: the usual quality of a film would turn it into porridge. */
export declare const QUALITIES: Record<Quality, Rate>;
export declare const findCodec: (format: "mp4" | "webm", width: number, height: number, frameRate: number) => Promise<VideoCodec | null>;
