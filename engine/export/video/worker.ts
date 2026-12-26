import { draw } from "./draw.ts";
import type { News, Order } from "./record.ts";

const say = (news: News) => postMessage(news);

addEventListener("message", ({ data }: MessageEvent<Order>) => {
  draw(data, (share) => say({ type: "progress", share })).then(
    (value) => say({ type: "done", value }),
    (error: unknown) => say({ type: "failed", error }),
  );
});
