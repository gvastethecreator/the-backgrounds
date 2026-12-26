import { mount as play, type Player as PlanPlayer, type PlayerOptions } from "../../engine/player/mount.ts";
import { type AnyLook, type Look, type Piece, planOf } from "./piece.ts";

export interface Player<Controls = object, Variant extends string = string>
  extends Omit<PlanPlayer, "update" | "drawExact" | "seekExact"> {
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
export function mount<Controls, Variant extends string>(
  element: HTMLElement,
  piece: Piece<Controls, Variant>,
  look?: NoInfer<Look<Variant> & Controls>,
  options?: PlayerOptions,
): Player<Controls, Variant> {
  const drawn = piece as unknown as Piece;
  let current: AnyLook = { ...look };
  const player = play(element, planOf(drawn, current), options);
  return Object.assign(player, {
    set(next: Look<Variant> & Controls) {
      const changed: AnyLook = { ...current, ...next };
      const plan = planOf(drawn, changed);
      current = changed;
      return player.update(plan);
    },
  });
}
