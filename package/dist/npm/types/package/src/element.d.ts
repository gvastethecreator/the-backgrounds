import { type Player } from "./mount.js";
export interface TheBackgroundElement extends HTMLElement {
    /** Once its piece has arrived. */
    readonly player: Player | undefined;
}
declare global {
    interface HTMLElementTagNameMap {
        "the-background": TheBackgroundElement;
    }
}
