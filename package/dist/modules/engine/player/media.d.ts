import type { Plan } from "./plan.js";
export type Media = ReturnType<typeof createMedia>;
export declare function createMedia(gl: WebGL2RenderingContext): {
    /** Someone is waiting for an exact picture: each drawing brings the frames that belong to it. */
    exact: boolean;
    /** A video that is not playing has got to where it was asked to. */
    changed(): void;
    /** Starts reading the files of `next`. Call until it says true. Throws if one cannot be read. */
    load({ media }: Plan): boolean;
    /** Changes to a loaded plan and frees what it does not use. */
    use({ media, loop }: Pick<Plan, "media" | "loop">): void;
    /** The texture of an image of the plan. */
    texture: (name: string) => WebGLTexture;
    /** Takes the new frames. */
    refresh(): void;
    /** The browser moves the videos while the player plays. */
    play(on: boolean, time: number): void;
    /** Seconds that the clock should gain to go with the first video, or with the frame it has `stopped` at. */
    drift(time: number, stopped?: boolean): number;
    /**
     * Takes the videos to a second of the player. `changed` says when the still ones are there.
     * Near it they are let be if they play, and also still ones if it is only to be drawn `again`:
     * the frame in sight does not move because somebody touches a control.
     */
    aim(time: number, again?: boolean): void;
    /** The same, to wait for. */
    reach(time: number): Promise<void>;
    /** Free the textures even when the context is shared. */
    dispose(): void;
};
