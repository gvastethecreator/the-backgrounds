import type { Plan } from "../player/plan.js";
export interface ReactOptions {
    plan: Plan;
    /** The script that `playerOf` gives. */
    player: string;
    title: string;
    /** The name of the component, in capitals as React wants it. */
    name: string;
    fallback: string;
    /** Fills its parent. Without it, goes behind all of the page. */
    section?: boolean;
    pauseButton?: boolean;
}
/** One file with a component, its types and nothing to install. */
export declare function exportReact({ plan, player, title, name, fallback, section, pauseButton }: ReactOptions): string;
