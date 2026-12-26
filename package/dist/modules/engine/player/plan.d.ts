/**
 * What the player draws. Plain data: the compiler builds it, an export carries it.
 *
 * Every image between passes is linear light multiplied by its opacity, in 16-bit floats.
 */
export interface Plan {
    /** Fragment shader bodies. The player adds the header in `card.ts`. */
    shaders: string[];
    /** In drawing order. */
    passes: Pass[];
    /** Seconds one turn of `uPhase` takes. */
    loop: number;
    /** Seconds of the past that still show in the picture. */
    settle: number;
    /** The second shown when nothing may move. */
    still: number;
    /** The files of the person that passes read, by the name of their image. */
    media?: Record<string, MediaFile>;
    /** While it plays, `uValue` is the hour of whoever looks. */
    clock?: boolean;
}
/** A picture or a video of the person. */
export interface MediaFile {
    /** An address of any kind: `blob:`, `data:` or next to the page. */
    src: string;
    /** Only a video has it: how long it lasts. It is repeated whole, a little slower or faster to fit in the loop. */
    seconds?: number;
}
export interface Pass {
    /** Index in `shaders`. */
    shader: number;
    /** A number, a `vec2`, a `vec3`, or a `vec4[]` one after another. */
    values: Record<string, number | number[]>;
    /** Sampler name → image name. An image with memory also sets `<sampler>Age`, in seconds. */
    reads: Record<string, string>;
    /** The image it writes. Without one, it writes to the screen. */
    output?: string;
    /** Texels on the short side. Without it or `cell`, the size of the canvas. */
    size?: number;
    /** One texel for each cell of this many CSS pixels, and one more to spare in each direction. */
    cell?: readonly [width: number, height: number];
    memory?: Memory;
    /** Drawn again only if its values, what it reads or the size change. */
    once?: true;
}
/**
 * A pass with memory reads what it wrote before. Its image name is its identity:
 * the memory survives any change of plan that keeps the name.
 *
 * - `"frame"`: about 60 times a second, following the picture. The age tells how long it has been.
 * - A rate: exactly that many steps a second, whatever the screen does. `uStep` counts them
 *   from 0, and `warmup` steps run before the first picture.
 */
export type Memory = "frame" | {
    rate: number;
    warmup: number;
};
