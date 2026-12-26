import { type Player as PlanPlayer, type PlayerOptions } from "../../engine/player/mount.js";
import { type Look, type Piece } from "./piece.js";
export interface Player<Controls = object, Variant extends string = string> extends Omit<PlanPlayer, "update" | "drawExact" | "seekExact"> {
    /**
     * Changes only what it is given; `undefined` goes back to what the variant says. The old picture stays until the new one is
     * ready.
     */
    set(look: Look<Variant> & Controls): Promise<void>;
}
/**
 * Fills `element` with a background: an empty layer behind your content, which must be positioned.
 * Throws when the device has no WebGL2; what the element had behind stays in sight.
 */
export declare function mount<Controls, Variant extends string>(element: HTMLElement, piece: Piece<Controls, Variant>, look?: NoInfer<Look<Variant> & Controls>, options?: PlayerOptions): Player<Controls, Variant>;
