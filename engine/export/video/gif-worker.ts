import { Encoder } from "modern-gif";
import type { Quality } from "./record.ts";

export type GifOrder =
  | { type: "open"; width: number; height: number; quality: Quality }
  /** `delay` in milliseconds, whole tens. */
  | { type: "frame"; data: Uint8ClampedArray<ArrayBuffer>; delay: number }
  | { type: "finish" };
export type GifNews = { packed?: ArrayBuffer; error?: string };

/** One of the 256 colors of the palette is kept for what does not change from one frame to the next. */
const COLORS: Record<Quality, number> = { low: 63, medium: 127, high: 255 };

const say = (news: GifNews, transfer: Transferable[] = []) => postMessage(news, { transfer });
const fail = (error: unknown) => say({ error: String(error) });
// Some errors of the encoder reach nobody, and its promise never ends.
addEventListener("unhandledrejection", ({ reason }) => fail(reason));

let encoder: Encoder;
let queue = Promise.resolve();
addEventListener("message", ({ data: order }: MessageEvent<GifOrder>) => {
  queue = queue
    .then(async () => {
      if (order.type === "open")
        encoder = new Encoder({
          width: order.width,
          height: order.height,
          maxColors: COLORS[order.quality],
        });
      if (order.type === "frame") await encoder.encode({ data: order.data, delay: order.delay });
      if (order.type === "finish") {
        const packed = await encoder.flush("arrayBuffer");
        say({ packed }, [packed]);
      }
    })
    .catch(fail);
});
