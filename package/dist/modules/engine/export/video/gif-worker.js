import { Encoder } from "modern-gif";
/** One of the 256 colors of the palette is kept for what does not change from one frame to the next. */
const COLORS = { low: 63, medium: 127, high: 255 };
const say = (news, transfer = []) => postMessage(news, { transfer });
const fail = (error) => say({ error: String(error) });
// Some errors of the encoder reach nobody, and its promise never ends.
addEventListener("unhandledrejection", ({ reason }) => fail(reason));
let encoder;
let queue = Promise.resolve();
addEventListener("message", ({ data: order }) => {
    queue = queue
        .then(async () => {
        if (order.type === "open")
            encoder = new Encoder({
                width: order.width,
                height: order.height,
                maxColors: COLORS[order.quality],
            });
        if (order.type === "frame")
            await encoder.encode({ data: order.data, delay: order.delay });
        if (order.type === "finish") {
            const packed = await encoder.flush("arrayBuffer");
            say({ packed }, [packed]);
        }
    })
        .catch(fail);
});
