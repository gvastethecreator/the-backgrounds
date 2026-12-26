import { mount, type Player, type PlayerOptions } from "../../engine/player/mount.ts";
import type { Plan } from "../../engine/player/plan.ts";

export type PlanPlayer = Player;

/** Plays a plan, with its effects and its photos or videos. `mount` plays a background. */
export const mountPlan: (element: HTMLElement, plan: Plan, options?: PlayerOptions) => PlanPlayer = mount;
