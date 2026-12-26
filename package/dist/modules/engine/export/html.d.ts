import type { PlayerOptions } from "../player/mount.js";
import type { Plan } from "../player/plan.js";
import type { Players } from "./player.js";
export interface HtmlOptions {
    plan: Plan;
    /** The script that `playerOf` gives. */
    player: string;
    title: string;
    /** CSS background in sight until the first picture, and when WebGL2 is missing: see `fallback.ts`. */
    fallback: string;
    /** Inside a section of the page, which moves with it. Without it, fixed behind all of the page. */
    section?: boolean;
    /** A button in the corner to stop it. */
    pauseButton?: boolean;
    /** The other options of the player that are not the usual ones. */
    options?: Pick<PlayerOptions, "maxPixels" | "maxFps" | "adapt">;
}
/** The one that a scene needs, of those of `buildPlayers` or, in a program made with Vite, of `virtual:player`. */
export declare const playerOf: ({ media }: Plan, players: Players) => string;
/** The plan as a JavaScript object. One pass per line, so its values can be found and changed by hand. */
export declare function settingsOf(plan: Plan): string;
/** One page that plays the plan. It needs no network, except for the files that `packMedia` puts next to it. */
export declare function exportHtml({ plan, player, title, fallback, section, pauseButton, options }: HtmlOptions): string;
/** Nothing inside a script may look like the end of it, or like a comment. */
export declare const inScript: (code: string) => string;
