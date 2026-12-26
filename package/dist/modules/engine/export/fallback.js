import { mount } from "../player/mount.js";
/**
 * The still picture of a scene as a CSS background of a few hundred bytes: small, and blurred when
 * the browser stretches it. It is in sight until the player has its first picture. Needs a page.
 */
export async function fallbackOf(plan) {
    const element = document.createElement("div");
    element.style.cssText = "position:absolute;left:-9999px;width:1280px;height:720px";
    document.body.append(element);
    let player;
    try {
        player = mount(element, plan, { paused: true });
        await player.ready;
        await player.seekExact(plan.still);
        const small = document.createElement("canvas");
        small.width = 32;
        small.height = 18;
        const paper = small.getContext("2d");
        paper.imageSmoothingQuality = "high";
        paper.filter = "blur(1px)";
        // Its edges, where the blur mixes with nothing, stay outside.
        paper.drawImage(player.canvas, -3, -2, small.width + 6, small.height + 4);
        return `url(${small.toDataURL("image/webp", 0.7)}) center/cover`;
    }
    finally {
        player?.dispose();
        element.remove();
    }
}
