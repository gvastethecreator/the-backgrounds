import type { ReactElement } from "react";
import type { Plan } from "../../engine/player/plan.ts";
import { Layer, type LayerProps } from "./layer.tsx";
import { mountPlan } from "./plan.ts";

export type { LayerProps, Plan };

export interface BackgroundProps extends LayerProps {
  /** Declared outside of the component, or it starts again with every render. */
  plan: Plan;
}

/** Plays a plan, with its effects. For one background with its controls, `the-backgrounds/react/<id>`. */
export const Background = ({ plan, ...props }: BackgroundProps): ReactElement => (
  <Layer {...props} mount={mountPlan} plan={() => plan} mark={plan} />
);
