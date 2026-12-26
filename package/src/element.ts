/** `<the-background piece="plasma" variant="ember" reach="120"></the-background>` */
import type { Control, Value } from "../../engine/contract.ts";
import type { PlayerOptions } from "../../engine/player/mount.ts";
import pieces from "virtual:pieces";
import { mount, type Player } from "./mount.ts";
import { fallbackOf, LOOK, type Piece } from "./piece.ts";

export interface TheBackgroundElement extends HTMLElement {
  /** Once its piece has arrived. */
  readonly player: Player | undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    "the-background": TheBackgroundElement;
  }
}

/** What an attribute says, by the kind of its control. */
const READ: { [kind in Control["kind"]]?: (text: string) => Value } = {
  number: parseFloat,
  choice: String,
  color: (text) => text.trim(),
  point: (text) => text.trim().split(/[\s,]+/).map(parseFloat) as [number, number],
  // As in a CSS gradient: `#000, #f00 30%, #fff`. Without a place, each one in its own, evenly.
  palette: (text) =>
    text.split(",").map((stop, i, { length }) => {
      const [color = "", at] = stop.trim().split(/\s+/);
      return [at ? parseFloat(at) / 100 : i / Math.max(1, length - 1), color];
    }),
};

/** HTML does not tell capitals, and `max-fps` is easier to read. */
const plain = (name: string) => name.replaceAll("-", "").toLowerCase();

const TAG = "the-background";

// A server also imports this file.
if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
  customElements.define(
    TAG,
    class extends HTMLElement implements TheBackgroundElement {
      player: Player | undefined;
      #piece: Piece | undefined;
      #sheet = document.createElement("style");
      /** What cannot change without starting again, and the rest. */
      #started = "";
      #shown = "";
      #paused = false;
      #watch = new MutationObserver(() => void this.#refresh());

      constructor() {
        super();
        this.attachShadow({ mode: "open" }).append(this.#sheet);
        this.#dress("none");
      }

      connectedCallback() {
        this.#watch.observe(this, { attributes: true });
        void this.#refresh();
      }

      disconnectedCallback() {
        this.#watch.disconnect();
        this.#stop();
      }

      /** Any style of the page goes over these. */
      #dress(background: string) {
        this.#sheet.textContent = `:host{position:absolute;inset:0;z-index:-1;background:${background}}`;
      }

      #read() {
        const said = new Map([...this.attributes].map(({ name, value }) => [plain(name), value]));
        return {
          id: said.get("piece") ?? "",
          paused: said.has("paused"),
          button: said.has("pausebutton"),
          limits: { maxFps: Number(said.get("maxfps")), maxPixels: Number(said.get("maxpixels")) },
          look: ({ controls }: Piece) =>
            Object.fromEntries([
              ...LOOK.map((name) => {
                const text = said.get(name);
                return [name, text === undefined || name === "variant" ? text : parseFloat(text)];
              }),
              ...Object.entries(controls).map(([name, { kind }]) => {
                // `style` is of HTML.
                const text = said.get(name === "style" ? "piecestyle" : plain(name));
                return [name, text === undefined ? text : READ[kind]!(text)];
              }),
            ]),
        };
      }

      async #refresh() {
        const { id, button, limits } = this.#read();
        const start = JSON.stringify([id, button, limits]);
        try {
          if (start === this.#started) {
            if (this.player) this.#change(this.player, this.#piece!);
            return;
          }
          this.#stop();
          this.#started = start;
          if (!id) return;
          if (!Object.hasOwn(pieces, id)) throw new Error(`There is no background called "${id}".`);
          const { default: piece } = await pieces[id]!();
          // It may have gone or changed meanwhile, or gone and come back.
          if (this.#started !== start || this.player) return;
          this.#begin(piece, button, limits);
        } catch (error) {
          // A background is not worth an error in the page. With other attributes it may be right.
          if (!this.player) this.#started = "";
          console.warn(error);
        }
      }

      #begin(piece: Piece, button: boolean, { maxFps, maxPixels }: { maxFps: number; maxPixels: number }) {
        const { look, paused } = this.#read();
        const own = look(piece);
        this.#dress(fallbackOf(piece, own));
        const options: PlayerOptions = { paused, ...(maxFps && { maxFps }), ...(maxPixels && { maxPixels }) };
        // Next to it and not inside, where the content of the page would cover it.
        const home = getComputedStyle(this).position === "fixed" ? document.body : this.parentElement;
        if (button && home) options.pauseButton = home;
        this.#piece = piece;
        this.#shown = JSON.stringify(own);
        this.#paused = paused;
        this.player = mount(this, piece, own, options);
        // Out of the reach of the styles of the page, and of a framework that counts the children.
        this.shadowRoot!.append(this.player.canvas);
        this.player.ready.catch(console.warn);
      }

      #change(player: Player, piece: Piece) {
        const { look, paused } = this.#read();
        // Only if the page says so: the person has a button too.
        if (paused !== this.#paused) {
          this.#paused = paused;
          if (paused) player.pause();
          else player.play();
        }
        const own = look(piece);
        const shown = JSON.stringify(own);
        if (shown === this.#shown) return;
        this.#shown = shown;
        this.#dress(fallbackOf(piece, own));
        player.set(own).catch(console.warn);
      }

      #stop() {
        this.#started = "";
        this.player?.dispose();
        this.player = undefined;
      }
    },
  );
}
