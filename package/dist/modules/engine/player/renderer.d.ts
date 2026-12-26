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
/** One map per WebGL2 context, keyed by shader source. Its owner deletes unused programs. */
export type Programs = Map<string, WebGLProgram>;
/** Program state follows the WebGL object across renderers and dies with it. */
interface Program extends WebGLProgram {
    mark?: WebGLSync | null;
    locations?: Record<string, WebGLUniformLocation | null>;
}
/** Whether a program can be used or deleted without waiting for the driver. */
export declare function isLinked(gl: WebGL2RenderingContext, program: Program): boolean;
/** With shared programs, draw into the lower left corner of a canvas sized by the caller. */
export declare function createRenderer(gl: WebGL2RenderingContext, inputs: Inputs, shared?: Programs): {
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
    view?: ((name: string) => void) | undefined;
    drop?: ((name: string) => void) | undefined;
    /** The picture at `time`, going forward from the last one. */
    draw(time: number): Drawing;
    /** The picture at `time`, whatever was drawn before. Simulations count from `origin`. */
    seek(time: number, origin?: number): Drawing;
} & {
    view(name: string): void;
    drop(name: string): void;
};
export {};
