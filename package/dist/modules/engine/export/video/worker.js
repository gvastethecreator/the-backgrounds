import { draw } from "./draw.js";
const say = (news) => postMessage(news);
addEventListener("message", ({ data }) => {
    draw(data, (share) => say({ type: "progress", share })).then((value) => say({ type: "done", value }), (error) => say({ type: "failed", error }));
});
