export interface VideoInfo {
    seconds: number;
    width: number;
    height: number;
    fps: number;
    /** It may let see what is behind. */
    alpha: boolean;
}
export interface Cut {
    /** Seconds of the original. */
    from: number;
    to: number;
    /**
     * Seconds in which its end melts into its beginning. The clip is that much shorter, since they
     * play at once. At 0 it just jumps back. Without it, a second, or a quarter of what is short.
     */
    fade?: number;
    /** 2 goes twice as fast. */
    speed?: number;
    /** The most pixels of its long side, and frames per second. */
    longest?: number;
    fps?: number;
    signal?: AbortSignal;
    /** From 0 to 1. */
    onProgress?: (share: number) => void;
}
export interface Clip {
    blob: Blob;
    /** What `MediaFile` asks for: exactly the frames that it has. */
    seconds: number;
    width: number;
    height: number;
    fps: number;
}
/** What there is to know of a video before cutting it. Rejects, with a reason for the person, if it cannot be used. */
export declare function readVideo(file: Blob): Promise<VideoInfo>;
/**
 * A part of a video as a new one, mute, that goes from its last frame to the first without a jump.
 * Frame `i` is exactly the one of its second, however slow this computer is.
 */
export declare function cutLoop(file: Blob, cut: Cut): Promise<Clip>;
