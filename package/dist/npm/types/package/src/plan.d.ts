import { type Player, type PlayerOptions } from "../../engine/player/mount.js";
import type { Plan } from "../../engine/player/plan.js";
export type PlanPlayer = Player;
/** Plays a plan, with its effects and its photos or videos. `mount` plays a background. */
export declare const mountPlan: (element: HTMLElement, plan: Plan, options?: PlayerOptions) => PlanPlayer;
