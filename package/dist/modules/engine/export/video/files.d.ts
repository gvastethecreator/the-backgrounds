import type { VideoOrder } from "./record.js";
/** Where the frames of the loop go, in order. */
export interface Sink {
    /** RGBA from the upper left corner. Whatever it needs of the rows, it copies before it answers. */
    add(rows: Uint8Array): Promise<void>;
    /** Everything is in its file. Gives the bytes. */
    finish(): Promise<number>;
    /** It is no longer wanted: takes away what it has written. */
    abort(): Promise<void>;
}
export declare function openSink(order: VideoOrder): Promise<Sink>;
