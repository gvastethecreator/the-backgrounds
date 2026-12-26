import type { Cut } from "./video.js";
/** How long a clip is, in frames that fit exactly in its seconds. The shortest is a tenth of a second. */
export declare function lengthOf({ from, to, fade, speed }: Pick<Cut, "from" | "to" | "fade" | "speed">, fps: number): {
    frames: number;
    seconds: number;
    melted: number;
};
