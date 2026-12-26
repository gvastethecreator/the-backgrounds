import type { ReactElement } from "react";
import type { Plan } from "../../engine/player/plan.js";
import { type LayerProps } from "./layer.js";
export type { LayerProps, Plan };
export interface BackgroundProps extends LayerProps {
    /** Declared outside of the component, or it starts again with every render. */
    plan: Plan;
}
/** Plays a plan, with its effects. For one background with its controls, `the-backgrounds/react/<id>`. */
export declare const Background: ({ plan, ...props }: BackgroundProps) => ReactElement;
