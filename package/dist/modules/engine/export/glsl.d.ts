import type { Plan } from "../player/plan.js";
/** One statement in each line. The compiler leaves it all in one. */
export declare function readable(glsl: string): string;
/** Only the shaders, for who has an engine of their own: what each one reads, where it writes and its values. */
export declare function exportGlsl({ plan, player, title }: {
    plan: Plan;
    player: string;
    title: string;
}): string;
