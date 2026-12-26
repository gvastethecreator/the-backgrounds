import type { Scene } from "../contract.js";
import type { Plan } from "../player/plan.js";
export interface CompileOptions {
    /** Off, every effect gets a pass of its own. The picture is the same. */
    fuse?: boolean;
}
export declare function compile(scene: Scene, { fuse }?: CompileOptions): Plan;
