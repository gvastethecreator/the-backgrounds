import type { Scene } from "../engine/contract.js";
import type { MediaFile } from "../engine/player/plan.js";
import type { Catalog } from "./catalog.js";
import type { Project } from "./schema.js";
/** The address of a file of the person by its id, or undefined if it is not here. */
export type AddressOf = (id: string) => string | undefined;
/**
 * The project as the compiler takes it: without what is hidden or this app does not have. Null if that is the background.
 * `solo`: only that effect, also if it is hidden. `bare`: none. Where a file of the person is not here, the sample shows.
 */
export declare function sceneOf(project: Project, catalog: Catalog, addressOf: AddressOf, { solo, bare }?: {
    solo?: string | null;
    bare?: boolean;
}): Scene | null;
/** What a project says of a file of the person. */
export interface OwnFile extends MediaFile {
    /** The one that it had when it was chosen. */
    name?: string | undefined;
    /** Of a video: what it was cut from, to cut it again. */
    clip?: OwnClip | undefined;
}
/** A part of a video of the person, in its seconds. */
export interface OwnClip {
    /** Which one this browser keeps, whole as it came. */
    source: string;
    from: number;
    to: number;
    speed: number;
    /** Seconds in which its end melts into its beginning. Without it, what suits its length. */
    fade?: number | undefined;
}
/** The files of the person that it needs, and the effect that each one is of, if it is not of the background. */
export declare function filesOf({ background, effects }: Pick<Project, "background" | "effects">): (OwnFile & {
    effect?: string;
})[];
