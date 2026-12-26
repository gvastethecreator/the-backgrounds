import type { Plan } from "../player/plan.js";
export interface Packed {
    plan: Plan;
    /** What goes next to the page, with the name that the plan has for it. */
    files: {
        name: string;
        blob: Blob;
    }[];
}
interface PackOptions {
    /** A picture goes next to the page too. */
    beside?: boolean;
    /** What their names begin with. */
    prefix?: string;
    /** Where the code looks for them: `/` for a folder that a site serves at its root. */
    base?: string;
}
/**
 * Takes the files of a plan out of the program: a picture inside of the plan, and a video always next to
 * the page. It reads them here and sends nothing anywhere.
 */
export declare function packMedia(plan: Plan, { beside, prefix, base }?: PackOptions): Promise<Packed>;
export {};
