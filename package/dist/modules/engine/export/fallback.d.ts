import type { Plan } from "../player/plan.js";
/**
 * The still picture of a scene as a CSS background of a few hundred bytes: small, and blurred when
 * the browser stretches it. It is in sight until the player has its first picture. Needs a page.
 */
export declare function fallbackOf(plan: Plan): Promise<string>;
