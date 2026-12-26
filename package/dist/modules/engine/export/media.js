const ENDINGS = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "video/mp4": "mp4", "video/webm": "webm",
};
/**
 * Takes the files of a plan out of the program: a picture inside of the plan, and a video always next to
 * the page. It reads them here and sends nothing anywhere.
 */
export async function packMedia(plan, { beside = false, prefix = "", base = "" } = {}) {
    const files = [];
    const known = new Map();
    const place = async ({ src, seconds }) => {
        const blob = await (await fetch(src)).blob();
        if (!seconds && !beside)
            return dataOf(blob);
        const kind = `${prefix}${seconds ? "video" : "image"}`;
        const count = files.filter(({ name }) => name.startsWith(kind)).length;
        const name = `${kind}${count ? count + 1 : ""}.${ENDINGS[blob.type] ?? blob.type.split("/")[1]}`;
        files.push({ name, blob });
        return base + name;
    };
    const media = {};
    for (const [image, file] of Object.entries(plan.media ?? {})) {
        if (!known.has(file.src))
            known.set(file.src, await place(file));
        media[image] = { ...file, src: known.get(file.src) };
    }
    return { plan: plan.media ? { ...plan, media } : plan, files };
}
const dataOf = (blob) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
});
