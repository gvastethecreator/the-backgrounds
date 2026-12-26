import type { Quality } from "./record.js";
export type GifOrder = {
    type: "open";
    width: number;
    height: number;
    quality: Quality;
}
/** `delay` in milliseconds, whole tens. */
 | {
    type: "frame";
    data: Uint8ClampedArray<ArrayBuffer>;
    delay: number;
} | {
    type: "finish";
};
export type GifNews = {
    packed?: ArrayBuffer;
    error?: string;
};
