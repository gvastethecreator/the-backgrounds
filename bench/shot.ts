/**
 * Pictures and videos of a background, or of an effect over another one:
 *
 *   node bench/shot.ts plasma                          its first variant
 *   node bench/shot.ts plasma --variant all            a sheet with all of them, on a desktop and on a phone
 *   node bench/shot.ts plasma --variant ember --video  one loop in WebM
 *
 * --size 1280x720   in CSS pixels        --density 2   texels in each one, as a phone or a 4K screen
 * --time 2.5        seconds              --effects bloom,trails:motion   each with a variant or its first one
 * --over lights:paper                    the background, and its variant, under an effect. Without the
 *                                        variant, one with the `tone` that the effect asks for
 * --seed 7          another composition. With several, `--seed 1,2,3,4`, a sheet with all of them
 * --set curl=80     a value, as many times as needed; a palette or a point, `core=[68,52]`, in JSON
 * --set file=photo.jpg                   and in a control for a file, a picture of this computer
 * --html            the exported page    --fps 30      of the video
 * --out folder      instead of shots/<name>/ in `BENCH_DIR`, or in the temporary files of the system
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Page } from "playwright-core";
import { compile } from "../engine/compile/compile.ts";
import type { Value } from "../engine/contract.ts";
import { exportHtml, playerOf } from "../engine/export/html.ts";
import { buildPlayers } from "../engine/export/player.ts";
import { bundlePage, launch, open, run } from "./browser.ts";
import { SHARED, withGpu } from "./gpu.ts";
import { effectOf, groundOf, isEffect, loadBackground, loadEffect, sceneOf } from "./pieces.ts";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    variant: { type: "string" },
    size: { type: "string", default: "1280x720" },
    density: { type: "string", default: "1" },
    time: { type: "string" },
    effects: { type: "string", default: "" },
    over: { type: "string", default: "lights" },
    seed: { type: "string" },
    set: { type: "string", multiple: true, default: [] },
    fps: { type: "string", default: "30" },
    video: { type: "boolean", default: false },
    html: { type: "boolean", default: false },
    out: { type: "string" },
  },
});
const [id] = positionals;
if (!id) throw new Error("Say which background or effect: node bench/shot.ts plasma");

const size = options.size.split("x").map(Number) as [number, number];
if (size.length !== 2 || !size.every((side) => side > 0)) throw new Error("--size is like 1280x720");
const seeds = options.seed?.split(",").map(Number) ?? [undefined];
if (!seeds.every((seed) => seed === undefined || (Number.isInteger(seed) && seed >= 0)))
  throw new Error("--seed is a whole number, or several: 1,2,3");
const set = Object.fromEntries(
  options.set.map((text): [string, Value] => {
    const at = text.indexOf("=");
    const value = text.slice(at + 1);
    return [text.slice(0, at), /^[[\d.-]/.test(value) ? (JSON.parse(value) as Value) : value];
  }),
);

const TYPES: Record<string, string> = { jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp" };
for (const [name, value] of Object.entries(set)) {
  const type = TYPES[/\.(\w+)$/.exec(String(value))?.[1]?.toLowerCase() ?? ""];
  if (type) set[name] = { src: `data:image/${type};base64,${readFileSync(String(value), "base64")}` };
}

const [overId, overVariant] = options.over.split(":") as [string, string?];
const effect = isEffect(id) ? await loadEffect(id) : undefined;
const background = await loadBackground(effect ? overId : id);
const { variants: known } = effect ?? background;
const names = options.effects.split(",").filter(Boolean);
const added = await Promise.all(
  names.map(async (name) => {
    const [other, variant] = name.split(":") as [string, string?];
    return effectOf(other, await loadEffect(other), variant);
  }),
);
const under = (variant: string) => overVariant ?? groundOf(background, effect?.variants[variant]?.tone);
const planOf = (variant: string, seed?: number) =>
  compile(
    effect
      ? sceneOf(overId, background, under(variant), {}, [effectOf(id, effect, variant, set), ...added], seed)
      : sceneOf(id, background, variant, set, added, seed),
  );
/** Which text reads on it: an effect goes by what it has under it. */
const toneOf = (variant: string) =>
  background.variants[effect ? under(variant) : variant]!.tone;

const variants =
  options.variant === "all" ? Object.keys(known) : [options.variant ?? Object.keys(known)[0]!];
const shots = variants.flatMap((variant) =>
  seeds.map((seed) => ({
    variant,
    seed,
    name: seed === undefined ? variant : `${variant}-seed${seed}`,
    plan: planOf(variant, seed),
  })),
);
/** Of what the sheet has several. */
const sheet = [
  ...(options.variant === "all" ? ["all"] : seeds.length > 1 ? variants : []),
  ...(seeds.length > 1 ? ["seeds"] : []),
].join("-");
const time = options.time === undefined ? undefined : Number(options.time);

const out = resolve(options.out ?? `${SHARED}/shots/${id}`);
mkdirSync(out, { recursive: true });
const nameOf = (variant: string) =>
  `${out}/${[id, variant, ...names].join("-")}`.replaceAll("\\", "/").replaceAll(/:(?=[^/]*$)/g, "-");
const save = (path: string, content: Buffer | string) => {
  writeFileSync(path, content);
  console.log(path);
};

/** Where the page hands over each frame of the video being made. */
let take: (jpeg: string) => Promise<void>;

const code = await bundlePage();
await withGpu(async () => {
  const browser = await launch();
  try {
    const page = await open(browser, code, { deviceScaleFactor: Number(options.density) });
    if (options.html) {
      const players = await buildPlayers();
      const title = (effect ?? background).label;
      for (const { name, plan } of shots) {
        const fallback = await run(page, "fallback", plan);
        save(`${nameOf(name)}.html`, exportHtml({ plan, player: playerOf(plan, players), title, fallback, pauseButton: true }));
      }
    }
    if (options.video) {
      for (const [i, { name }] of shots.entries()) await film(page, i, `${nameOf(name)}.webm`);
    } else if (sheet) {
      const cells = shots.map(({ variant, seed, plan }) => ({
        label: [known[variant]!.label, toneOf(variant), ...(seed === undefined ? [] : [`seed ${seed}`])].join(" · "),
        plan,
        time: time ?? plan.still,
      }));
      save(`${nameOf(sheet)}.png`, Buffer.from(await run(page, "sheet", cells), "base64"));
    } else {
      const [{ name, plan }] = shots as [(typeof shots)[number]];
      const picture = await run(page, "picture", plan, time ?? plan.still, size);
      save(`${nameOf(name)}.png`, Buffer.from(picture, "base64"));
    }
  } finally {
    await browser.close();
  }
});

/** One loop, each frame drawn at its own second however long it takes. */
async function film(page: Page, index: number, path: string) {
  const ffmpeg = spawn(
    "ffmpeg",
    [
      "-loglevel", "error", "-y",
      "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", options.fps, "-i", "-",
      // Two threads, to leave the rest of the computer free.
      "-c:v", "libvpx-vp9", "-crf", "24", "-b:v", "0", "-pix_fmt", "yuv420p",
      "-deadline", "realtime", "-cpu-used", "5", "-row-mt", "1", "-threads", "2", path,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const ended = new Promise<void>((done, fail) => {
    ffmpeg.once("error", fail);
    ffmpeg.once("close", (code) => (code ? fail(new Error(`ffmpeg ended with ${code}`)) : done()));
  });
  if (index === 0) await page.exposeFunction("give", (jpeg: string) => take(jpeg));
  take = (jpeg) =>
    new Promise((done) => {
      if (ffmpeg.stdin.write(Buffer.from(jpeg, "base64"))) done();
      else ffmpeg.stdin.once("drain", done);
    });
  try {
    await Promise.race([run(page, "video", shots[index]!.plan, size, Number(options.fps)), ended]);
  } finally {
    ffmpeg.stdin.end();
  }
  await ended;
  console.log(path);
}
