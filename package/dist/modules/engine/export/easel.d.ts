import type { Plan } from "../player/plan.js";
export interface Easel {
    /** Draws the scene as if it had always been going, and goes on from there. */
    start(time: number): Promise<void>;
    /** The next picture, of a moment after the last one. */
    next(time: number): Promise<void>;
    /** The picture, RGBA from the upper left corner. The same array each time. Only right after drawing. */
    pixels(): Uint8Array;
    readonly canvas: OffscreenCanvas;
    /** Gives the card its memory back. A page keeps it otherwise. */
    dispose(): void;
}
/**
 * The renderer of the player without a page: exactly the size asked for, whatever the screen is. `density` is how many of its
 * pixels make one of CSS, so that lines and grain are as thick as in the page.
 */
export declare function createEasel(plan: Plan, { width, height, density }: {
    width: number;
    height: number;
    density: number;
}): Promise<Easel>;
/** Lets the messages in. A timer would wait longer each time. */
export declare const breathe: () => Promise<void>;
