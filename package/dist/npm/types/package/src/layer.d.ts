import { type CSSProperties, type ReactElement } from "react";
import type { Player, PlayerOptions } from "../../engine/player/mount.js";
import type { Plan } from "../../engine/player/plan.js";
/** What the component of every background takes, besides its own controls. */
export interface LayerProps extends Pick<PlayerOptions, "maxFps" | "maxPixels" | "adapt" | "paused"> {
    className?: string | undefined;
    /**
     * Goes over its own, which fills the parent: `position: absolute`, `inset: 0` and `zIndex: -1`. With
     * `position: "fixed"` it goes behind all of the page.
     */
    style?: CSSProperties | undefined;
    /** CSS background in sight until the first picture, and when WebGL2 is missing. Without it, a color of its own. */
    fallback?: string | undefined;
    /** A button in the lower right corner to stop it. */
    pauseButton?: boolean | undefined;
}
interface Playing extends LayerProps {
    mount: (element: HTMLElement, plan: Plan, options: PlayerOptions) => Player;
    /** Makes the plan. Only in the browser, and it may throw. */
    plan: () => Plan;
    /** Another one means another plan. */
    mark: unknown;
}
export declare function Layer({ mount, plan, mark, className, style, fallback, paused, pauseButton, maxFps, maxPixels, adapt, }: Playing): ReactElement;
export {};
