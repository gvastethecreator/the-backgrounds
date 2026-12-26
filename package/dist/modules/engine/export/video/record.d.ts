import type { Plan } from "../../player/plan.js";
export declare const FORMATS: readonly ["mp4", "webm", "gif"];
export type Format = (typeof FORMATS)[number];
export type Quality = "low" | "medium" | "high";
export type VideoCodec = "avc" | "hevc" | "vp9" | "av1";
interface Size {
    width: number;
    height: number;
    /** Pixels of the file in each one of CSS. */
    density: number;
}
export interface VideoOptions extends Size {
    format: Format;
    quality: Quality;
    fps: number;
}
export interface PictureOptions extends Size {
    type: "png" | "webp";
    quality: Quality;
    /** Seconds. */
    time: number;
}
/**
 * `codec`: this browser cannot encode that format at that size. `limits`: a size, a speed or a length that the format does not
 * take. `failed`: anything else.
 */
export declare class VideoError extends Error {
    readonly reason: "codec" | "limits" | "failed";
    constructor(reason: VideoError["reason"], message: string);
}
/** What the worker needs to know. */
export interface VideoOrder extends VideoOptions {
    kind: "video";
    plan: Plan;
    /** Frames of the loop. */
    count: number;
    codec: VideoCodec | null;
    folder: FileSystemDirectoryHandle;
    name: string;
}
export type Order = VideoOrder | ({
    kind: "picture";
    plan: Plan;
} & PictureOptions);
export type News = {
    type: "progress";
    share: number;
} | {
    type: "done";
    value: Blob | number;
} | {
    type: "failed";
    error: unknown;
};
/** Whole frames: the loop lasts exactly `count / fps`. */
export declare const countOf: (seconds: number, fps: number) => number;
/** Why it could not be recorded, to say it before the person presses the button, or null if it can. */
export declare const whyNot: (seconds: number, options: VideoOptions) => Promise<VideoError | null>;
/**
 * Draws one loop frame by frame and writes it into `folder`. The last frame goes on to the first without repeating it. Gives
 * the bytes. If `signal` stops it, what it has written stays in `folder`, which is for one export. With a video of the person
 * it only goes on while its tab is in sight.
 */
export declare function record(plan: Plan, options: VideoOptions, to: {
    folder: FileSystemDirectoryHandle;
    name: string;
    signal: AbortSignal;
    onProgress(share: number): void;
}): Promise<number>;
/** One moment, at any size. */
export declare const picture: (plan: Plan, options: PictureOptions, signal: AbortSignal) => Promise<Blob>;
export {};
