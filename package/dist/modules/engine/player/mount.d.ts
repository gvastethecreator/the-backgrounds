import type { Plan } from "./plan.js";
import { type Inputs } from "./renderer.js";
export interface PlayerOptions {
    /** The canvas never has more pixels than this, however large or dense the screen is. */
    maxPixels?: number;
    paused?: boolean;
    /** Pictures per second at most. 30 is enough for what moves slowly. Without it, those of the screen. */
    maxFps?: number;
    /**
     * Draws fewer pixels when the device cannot keep up, and in the end 30 pictures per second.
     * On, unless told otherwise.
     */
    adapt?: boolean;
    /** Puts a pause button in the lower right corner of this element, or of the window if it is the body. */
    pauseButton?: HTMLElement;
    /**
     * Goes with the CSS animations inside of this element, that all last the same: it shows their moment, also if it was ready later or
     * the page was hidden, and stands still when they end. Without any, it goes on alone. The player of an exported file does not have it,
     * unless it was built with it.
     */
    steps?: Element;
}
export interface Player {
    readonly canvas: HTMLCanvasElement;
    /** The first plan to reach the screen is compiled and its files read. Rejects with what went wrong. */
    readonly ready: Promise<void>;
    /** Seconds played. */
    readonly time: number;
    /**
     * What the picture answers to. While it plays, `pointer` and `scroll` follow the page; otherwise
     * they can be set. `value` is for the page: `player.inputs.value = 0.7`.
     */
    readonly inputs: Inputs;
    play(): void;
    pause(): void;
    /** Changes the plan. The old one stays on screen until the new one is compiled and its files read. */
    update(plan: Plan): Promise<void>;
    /** Draws `time` now, going forward from the last picture: one frame of a video. */
    draw(time: number): void;
    /** Draws `time` now, whatever was drawn before. */
    seek(time: number): void;
    /**
     * The same two for a file: they wait until each video of the scene is at its very frame. `draw` and
     * `seek` show the one there is, and the right one when it comes. Pause it first, and read the canvas
     * as soon as it answers. Disposing while waiting for a frame rejects with AbortError. Only a player with media has them.
     */
    drawExact(time: number): Promise<void>;
    seekExact(time: number): Promise<void>;
    dispose(): void;
}
/**
 * Fills `element`, which must be positioned, with a canvas that plays `plan`.
 * Throws when the device cannot draw it; what the element had behind stays in sight.
 */
export declare function mount(element: HTMLElement, plan: Plan, { maxPixels, paused, maxFps, adapt, pauseButton, steps }?: PlayerOptions): Player;
