import type { Plan } from "../player/plan.js";
export interface ScriptOptions {
    plan: Plan;
    /** The script that `playerOf` gives. */
    player: string;
    title: string;
    /** The name of the file. */
    file: string;
    fallback: string;
    /** Fills what the line is pasted in. Without it, goes behind all of the page. */
    section?: boolean;
    pauseButton?: boolean;
}
/** What is pasted in the page. */
export declare const scriptLine: (file: string) => string;
/**
 * A script that puts the background in any page by itself. It leaves nothing in `window`, so there can be several, and lives in
 * a shadow root, so the styles of the page do not reach it.
 */
export declare function exportScript({ plan, player, title, file, fallback, section, pauseButton }: ScriptOptions): string;
