import { type Media } from "./media.js";
import type { Plan } from "./plan.js";
/** What the picture answers to. In an export or a still picture nobody is there. */
export interface Inputs {
    /** Where, from 0 to 1 from the lower left corner, and how much it is there, 0 to 1. */
    pointer: [x: number, y: number, presence: number];
    /** 0 to 1: how much of its own height the background has left behind. */
    scroll: number;
    /** A number from the page, such as the hour or how loud it sounds. The background says what it takes. */
    value?: number;
}
/**
 * Drawing yields between simulation steps, so a long one can be spread over several frames. An exact
 * one also yields what to wait for: the frame of a video.
 */
export type Drawing = Generator<void | Promise<void>, void>;
export type Renderer = ReturnType<typeof createRenderer>;
export declare function createRenderer(gl: WebGL2RenderingContext, inputs: Inputs): {
    /** Without `MEDIA` nobody asks for it. */
    media: Media;
    /** The card still prepares a program. To delete it now, or its context, would stop the whole page until it ends. */
    preparing: () => boolean;
    /** In texels, that need not be whole. */
    resize(w: number, h: number, texels: number): void;
    /** Starts compiling what `next` needs. Call until it says true. Throws the driver's log. */
    compile(next: Plan): boolean;
    /** Changes to a compiled plan and frees what it does not use. */
    use(next: Plan): void;
    /** The picture at `time`, going forward from the last one. */
    draw(time: number): Drawing;
    /** The picture at `time`, whatever was drawn before. Simulations count from `origin`. */
    seek(time: number, origin?: number): Drawing;
};
