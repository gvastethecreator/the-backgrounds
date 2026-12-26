import { breathe, createEasel } from "../easel.ts";
import { openSink } from "./files.ts";
import type { Sink } from "./files.ts";
import type { Order, Quality, VideoOrder } from "./record.ts";

const QUALITIES: Readonly<Record<Quality, number>> = { low: 0.75, medium: 0.88, high: 0.96 };

/** Makes what `order` says: the picture, or the bytes of the video that it leaves in its folder. In a worker or in the page. */
export const draw = (
  order: Order,
  onProgress: (share: number) => void,
  signal?: AbortSignal,
): Promise<Blob | number> =>
  order.kind === "video" ? video(order, onProgress, signal) : picture(order);

async function video(
  order: VideoOrder,
  onProgress: (share: number) => void,
  signal?: AbortSignal,
): Promise<number> {
  const { plan, count } = order;
  const easel = await createEasel(plan, order);
  let sink: Sink | undefined;
  try {
    // Everything is compiled: until then there is no file.
    sink = await openSink(order);
    for (let i = 0; i < count; i++) {
      signal?.throwIfAborted();
      const time = (i / count) * plan.loop;
      if (i) await easel.next(time);
      else await easel.start(time);
      await sink.add(easel.pixels());
      onProgress((i + 1) / count);
      // In the page, the window goes on.
      await breathe();
    }
    return await sink.finish();
  } catch (error) {
    await sink?.abort();
    throw error;
  } finally {
    easel.dispose();
  }
}

async function picture(order: Extract<Order, { kind: "picture" }>): Promise<Blob> {
  const { width, height, type, quality } = order;
  const easel = await createEasel(order.plan, order);
  try {
    await easel.start(order.time);
    // The canvas of the card is wiped at the end of this moment, and this one is not.
    const paper = new OffscreenCanvas(width, height);
    const pen = paper.getContext("2d");
    if (!pen) throw new RangeError("out of memory: there is no room for the picture");
    pen.drawImage(easel.canvas, 0, 0);
    return await paper.convertToBlob({ type: `image/${type}`, quality: QUALITIES[quality] });
  } finally {
    easel.dispose();
  }
}
