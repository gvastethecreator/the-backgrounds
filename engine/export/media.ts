import type { MediaFile, Plan } from "../player/plan.ts";

export interface Packed {
  plan: Plan;
  /** What goes next to the page, with the name that the plan has for it. */
  files: { name: string; blob: Blob }[];
}

const ENDINGS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "video/mp4": "mp4", "video/webm": "webm",
};

interface PackOptions {
  /** A picture goes next to the page too. */
  beside?: boolean;
  /** What their names begin with. */
  prefix?: string;
  /** Where the code looks for them: `/` for a folder that a site serves at its root. */
  base?: string;
}

/**
 * Takes the files of a plan out of the program: a picture inside of the plan, and a video always next to
 * the page. It reads them here and sends nothing anywhere.
 */
export async function packMedia(
  plan: Plan,
  { beside = false, prefix = "", base = "" }: PackOptions = {},
): Promise<Packed> {
  const files: Packed["files"] = [];
  const known = new Map<string, string>();
  const place = async ({ src, seconds }: MediaFile) => {
    const blob = await (await fetch(src)).blob();
    if (!seconds && !beside) return dataOf(blob);
    const kind = `${prefix}${seconds ? "video" : "image"}`;
    const count = files.filter(({ name }) => name.startsWith(kind)).length;
    const name = `${kind}${count ? count + 1 : ""}.${ENDINGS[blob.type] ?? blob.type.split("/")[1]}`;
    files.push({ name, blob });
    return base + name;
  };
  const media: Plan["media"] = {};
  for (const [image, file] of Object.entries(plan.media ?? {})) {
    if (!known.has(file.src)) known.set(file.src, await place(file));
    media[image] = { ...file, src: known.get(file.src)! };
  }
  return { plan: plan.media ? { ...plan, media } : plan, files };
}

const dataOf = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
