/// <reference path="./virtual.d.ts" />
import { type Plugin } from "vite";
/** What an export carries: the player alone, or with what reads the files of the person. */
export interface Players {
    plain: string;
    media: string;
}
export interface PlayersOptions {
    /** Whether they know the option `steps` of `mount`. Off, unless told otherwise: no page of `exportHtml` and the others uses it. */
    steps?: boolean;
    /** Include createRenderer and isLinked for views on a shared WebGL2 canvas. */
    shared?: boolean;
}
/** What WebGL calls these numbers. A script cannot make the names shorter, and there are so many that they weigh. */
export declare const NUMBERS: Readonly<Record<string, number>>;
/** Writes those numbers in the player. A name that is not in the list stays, and works too. */
export declare const numbers: () => Plugin;
export declare function buildPlayers({ steps, shared }?: PlayersOptions): Promise<Players>;
/** For the Vite of a program that exports: `import players from "virtual:player"` gives those scripts as text. */
export declare function playerSource(options?: PlayersOptions): Plugin;
