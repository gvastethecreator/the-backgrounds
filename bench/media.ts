/** The tests of the person's photos and videos. `engine.ts` runs them with the others. */
import type { Browser, JSHandle, Page } from "playwright-core";
import { compile } from "../engine/compile/compile.ts";
import type { Effect, Value } from "../engine/contract.ts";
import { exportHtml, playerOf } from "../engine/export/html.ts";
import type { Players } from "../engine/export/player.ts";
import type { Player } from "../engine/player/mount.ts";
import type { MediaFile, Plan } from "../engine/player/plan.ts";
import yourImage from "../shaders/backgrounds/your-image.ts";
import trails from "../shaders/effects/trails.ts";
import { open, run } from "./browser.ts";
import { chart, patchAt } from "./files.ts";
import pane from "./fixtures/pane.ts";
import { sceneOf } from "./pieces.ts";
import { serve } from "./serve.ts";

interface Row {
  name: string;
  pass: boolean;
  detail: string;
}

/** As it is, without moving. */
const STILL = { drift: 0, around: "clear" };
const planOf = (file: MediaFile, values: Record<string, Value> = {}, loop?: number, effects = false): Plan =>
  compile({
    ...sceneOf("image", yourImage, undefined, { file, ...STILL, ...values }, effects ? [{ id: "trails", definition: trails as Effect, values: { zoom: 0 } }] : []),
    ...(loop && { loop }),
  });

const FPS = 30;
/** Where the flat colors of the `code` video are, and which. */
const FLAT = [[200, 30, 30], [40, 160, 70], [40, 80, 200], [128, 128, 128]] as const;
const FLAT_PLACES = FLAT.map((_, i) => [(i + 0.5) / 4, 0.75] as const);

const worst = (seen: readonly (readonly number[])[], wanted: readonly (readonly number[])[]) =>
  Math.max(...wanted.flatMap((color, i) => color.map((value, c) => Math.abs(value - seen[i]![c]!))));

export function mediaTests(players: Players, code: string) {
  /** Video tools only work in a page with an address of its own. */
  const inPage = async <T>(browser: Browser, work: (page: Page) => Promise<T>): Promise<T> => {
    const site = await serve({ "": { type: "text/html", body: "<!doctype html><body>" } });
    try {
      const page = await open(browser, code, {}, site.address);
      return await work(page).finally(() => page.context().close());
    } finally {
      await site.close();
    }
  };

  /** The export and its files on a server, playing, stopped at a second of the loop: what it shows in a few places. */
  const served = async (
    browser: Browser,
    page: Page,
    plan: Plan,
    time: number,
    places: readonly (readonly [number, number])[],
  ) => {
    const packed = await run(page, "pack", plan);
    const html = exportHtml({ plan: packed.plan, player: playerOf(plan, players), title: "Media", fallback: "#111", options: { adapt: false } });
    const site = await serve({
      "": { type: "text/html", body: html },
      ...Object.fromEntries(
        packed.files.map(({ name, type, src }) => [name, { type, body: Buffer.from(src.slice(src.indexOf(",") + 1), "base64") }]),
      ),
    });
    const context = await browser.newContext({ viewport: { width: 640, height: 360 } });
    try {
      const other = await context.newPage();
      other.on("pageerror", (error) => console.error("export:", error.message));
      await other.goto(site.address);
      await other.evaluate("player.ready");
      await other.waitForTimeout(500);
      const player = (await other.evaluateHandle("player")) as JSHandle<Player>;
      const colors = await player.evaluate(
        async (player, [time, places]) => {
          player.pause();
          await player.seekExact(time);
          const gl = player.canvas.getContext("webgl2")!;
          return places.map(([u, v]) => {
            const color = new Uint8Array(4);
            gl.readPixels(Math.floor(u * 640), Math.floor((1 - v) * 360), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, color);
            return [...color];
          });
        },
        [time, places] as const,
      );
      return { colors, names: packed.files.map(({ name }) => name) };
    } finally {
      await context.close();
      await site.close();
    }
  };

  /** Points of the picture away from any border, and the color that a well framed file has there. */
  const expected = (size: readonly [number, number], fit: "cover" | "contain", focus: readonly [number, number]) => {
    const [width, height] = size;
    const part = [width / 3, height / 2] as const;
    const most = (fit === "cover" ? Math.max : Math.min)(...part);
    const places: [number, number][] = [];
    const colors: number[][] = [];
    for (let y = 1; y < 24; y++) {
      for (let x = 1; x < 24; x++) {
        const [u, v] = [x / 24, y / 24];
        const at = [focus[0] + ((u - focus[0]) * part[0]) / most, focus[1] + ((v - focus[1]) * part[1]) / most] as const;
        const near = [at[0] * 4, at[1] * 3].some((place) => Math.abs(place - Math.round(place)) < 0.04);
        if (near) continue;
        const outside = at.some((place) => place < 0 || place > 1);
        const [r, g, b, a] = outside ? [0, 0, 0, 0] : patchAt(...at);
        places.push([u, v]);
        // The canvas has the color multiplied by the opacity.
        colors.push([(r * a) / 255, (g * a) / 255, (b * a) / 255, a]);
      }
    }
    return { places, colors };
  };

  return {
    photo: async (page: Page, browser: Browser): Promise<Row[]> => {
      const rows: Row[] = [];
      for (const [title, size, fit, focus] of [
        ["fills a wide picture", [640, 360], "cover", [0.5, 0.5]],
        ["fills a phone, with its point of interest", [390, 844], "cover", [0.8, 0.3]],
        ["whole in a wide picture", [640, 360], "contain", [0.5, 0.5]],
        ["whole in a phone", [390, 844], "contain", [0.2, 0.7]],
      ] as const) {
        const { places, colors } = expected(size, fit, focus);
        // In the control, Y counts from below.
        const plan = planOf(chart(), { fit, focus: [100 * focus[0], 100 - 100 * focus[1]] });
        const gap = worst(await run(page, "look", plan, 0, places, [...size]), colors);
        rows.push({
          name: `a photo ${title}: its colors, its place and its transparency`,
          pass: gap <= 2,
          detail: `${places.length} points, the worst ${gap.toFixed(1)}/255 away`,
        });
      }

      await inPage(browser, async (page) => {
        const [turned, wide] = await run(page, "photos");
        const [left, right] = await run(page, "look", planOf(turned!, { fit: "cover" }), 0, [[0.5, 0.1], [0.5, 0.9]], [200, 400]);
        const upright = left![0]! > 150 && right![2]! > 150 && turned!.width === 200 && turned!.height === 400;
        const raw = await run(page, "look", planOf({ src: turned!.raw }), 0, [[0.5, 0.1], [0.5, 0.9]], [200, 400]);
        rows.push({
          name: "a photo that a phone took on its side stands up, and loses what the phone wrote in it",
          pass: upright && !turned!.note && worst(raw, [left!, right!]) <= 8,
          detail: `${turned!.width}×${turned!.height}, notes ${turned!.note ? "left" : "gone"}`,
        });
        // 200, 120, 40 of an Apple screen, in the colors of the web.
        const [imported] = await run(page, "look", planOf(wide!), 0, [[0.5, 0.5]]);
        const [direct] = await run(page, "look", planOf({ src: wide!.raw }), 0, [[0.5, 0.5]]);
        const gap = worst([imported!, direct!], [[213, 115, 0], [213, 115, 0]]);
        rows.push({ name: "a photo in wide colors keeps its look", pass: gap <= 4, detail: `${imported} and ${direct}` });

        const points = expected([640, 360], "cover", [0.5, 0.5]);
        for (const [title, values] of [["photo", {}], ["photo on its own haze, moving", { fit: "contain", around: "blur", drift: 60 }]] as const) {
          const plan = planOf(chart(), values);
          const shown = await served(browser, page, plan, 3, points.places);
          const here = await run(page, "look", plan, 3, points.places);
          const gap = worst(shown.colors, here);
          rows.push({ name: `an export and the same scene here, ${title}`, pass: gap <= 1 && !shown.names.length, detail: `${gap}/255, inside of the page` });
        }
        const beside = await run(page, "pack", planOf(chart()), true);
        rows.push({
          name: "and next to the page if asked",
          pass: beside.files.map(({ name }) => name).join() === "image.png" && Object.values(beside.plan.media!)[0]!.src === "image.png",
          detail: beside.files.map(({ name }) => name).join(),
        });
      });

      const seen = await run(page, "broken", planOf(chart()), planOf({ src: "data:image/png;base64,AAAA" }));
      rows.push({
        name: "a file that cannot be read is told, and the picture before it stays",
        pass: seen.first.includes("cannot be read") && seen.later.includes("cannot be read") && seen.color![0]! > 250,
        detail: seen.later,
      });
      const back = await run(page, "recovery", planOf(chart(), { drift: 50 }));
      rows.push({ name: "a photo comes back after a lost context", pass: back.lost && back.p99 <= 2, detail: `99 % within ${back.p99}/255` });

      const own = compile(sceneOf("pane", pane, "image", { photo: chart() }));
      const none = compile(sceneOf("pane", pane, "lamp", { photo: chart() }));
      const film = compile(sceneOf("pane", pane, "image", { photo: { src: "a.mp4", seconds: 4 } }));
      const [, , middle] = await run(page, "look", own, 1, [[0.1, 0.1], [0.9, 0.1], [0.9, 0.9]]);
      rows.push({
        name: "another background can ask for one, and only carries it in use",
        pass: !!own.media && !none.media && !!own.passes[0]!.once && !film.passes[0]!.once && film.loop === 4 && middle![3] === 255,
        detail: `${Object.keys(own.media ?? {}).join()}; without it, ${none.media ? "still there" : "nothing"}`,
      });
      return rows;
    },

    video: (_: Page, browser: Browser): Promise<Row[]> =>
      inPage(browser, async (page) => {
        const rows: Row[] = [];
        const source = await run(page, "film", "code", 4, FPS);
        const known = await run(page, "about", source);
        rows.push({
          name: "a video says what it is",
          pass: known.width === 640 && known.height === 360 && Math.abs(known.fps - FPS) < 0.01 && Math.abs(known.seconds - 4) < 0.04 && !known.alpha,
          detail: `${known.width}×${known.height}, ${known.seconds.toFixed(2)} s at ${known.fps.toFixed(2)}`,
        });

        // Any order, and past the end: it comes round again.
        const frames = [0, 89, 1, 45, 46, 44, 7, 60, 88, 90, 179, 13];
        const clip = await run(page, "cut", source, { from: 1, to: 4, fade: 0 });
        const plan = planOf(clip);
        const seen = await run(page, "numbers", plan, frames.map((frame) => frame / FPS));
        const wanted = frames.map((frame) => 30 + (frame % 90));
        rows.push({
          name: "each second has its very frame, in any order",
          pass: seen.join() === wanted.join() && plan.loop === 3,
          detail: `${seen.join(" ")}; ${clip.seconds} s, ${(clip.bytes / 1024).toFixed(0)} KB`,
        });
        const row = Array.from({ length: 91 }, (_, i) => i / FPS);
        const along = await run(page, "numbers", plan, row, "drawExact");
        rows.push({
          name: "and one after another, as for a video",
          pass: along.every((number, i) => number === 30 + (i % 90)),
          detail: `${along.filter((number, i) => number !== 30 + (i % 90)).length} wrong of ${along.length}`,
        });

        const fast = await run(page, "cut", source, { from: 0.5, to: 3.5, fade: 0, speed: 2 });
        const quick = await run(page, "numbers", planOf(fast), [0, 0.5, 1]);
        rows.push({
          name: "twice as fast, a frame of each two",
          pass: fast.seconds === 1.5 && quick.join() === "15,45,75",
          detail: `${fast.seconds} s: ${quick.join(" ")}`,
        });

        // 3 s in a loop of 7: two turns, a little faster.
        const fitted = await run(page, "numbers", planOf(clip, {}, 7), [0, 1.75, 3.5, 5.25].map((time) => time + 0.01));
        rows.push({
          name: "a video goes round whole times in any loop",
          pass: fitted[0] === 30 && fitted[2] === 30 && fitted[1] === 75 && fitted[3] === 75,
          detail: fitted.join(" "),
        });

        const colors = await run(page, "look", plan, 1, FLAT_PLACES);
        const gap = worst(colors, FLAT);
        rows.push({ name: "a video keeps its colors", pass: gap <= 4, detail: `the worst ${gap}/255 away, after being compressed twice` });

        const places = [...FLAT_PLACES, ...Array.from({ length: 9 }, (_, bit) => [((bit + 0.5) * 32) / 640, 16 / 360] as const)];
        const shown = await served(browser, page, plan, 47 / FPS, places);
        const here = await run(page, "look", plan, 47 / FPS, places);
        const apart = worst(shown.colors, here);
        rows.push({
          name: "an export shows the same frame as here, with its video next to it",
          pass: apart <= 1 && shown.names.join() === "video.mp4",
          detail: `${apart}/255, ${shown.names.join()}`,
        });

        const open = await run(page, "film", "open", 1, FPS);
        const through = await run(page, "cut", open, { from: 0, to: 1, fade: 0.2 });
        const [hole, bar] = await run(page, "look", planOf(through), 0.5, [[0.1, 0.5], [0.5, 0.5]]);
        rows.push({
          name: "a video that lets see through it goes on doing so",
          pass: hole![3]! <= 4 && bar![3]! >= 250 && Math.abs(bar![0]! - 224) <= 6,
          detail: `outside ${hole}, inside ${bar}`,
        });
        return rows;
      }),

    clip: (_: Page, browser: Browser): Promise<Row[]> =>
      inPage(browser, async (page) => {
        const rows: Row[] = [];
        const source = await run(page, "film", "slide", 3, FPS);
        const jumps = async (fade: number, effects = false) => {
          const clip = await run(page, "cut", source, { from: 0, to: 3, fade });
          const { gaps, seam } = await run(page, "steps", planOf(clip, {}, undefined, effects), FPS);
          return { seconds: clip.seconds, seam, most: Math.max(...gaps), near: Math.max(gaps[0]!, gaps.at(-1)!) };
        };
        const [closed, cut, trail] = [await jumps(1), await jumps(0), await jumps(1, true)];
        for (const [title, { seconds, seam, near }] of [["", closed], [", with Trails over it", trail]] as const) {
          rows.push({
            name: `a closed clip goes from its end to its beginning as from any frame to the next${title}`,
            pass: seam <= 1.25 * near && seconds === 2,
            detail: `${seam.toFixed(2)} there, ${near.toFixed(2)} next to it`,
          });
        }
        rows.push({
          name: "and one that is not closed is noticed",
          pass: cut.seam > 3 * cut.near && cut.seconds === 3,
          detail: `${cut.seam.toFixed(2)} there, ${cut.near.toFixed(2)} next to it`,
        });
        return rows;
      }),

    plays: (_: Page, browser: Browser): Promise<Row[]> =>
      inPage(browser, async (page) => {
        const clip = await run(page, "cut", await run(page, "film", "code", 4, FPS), { from: 0, to: 4, fade: 0 });
        const plan = planOf(clip);
        const { seen, paused, still, moved, draws, cancelled } = await run(page, "plays", plan, 2);
        const held = await run(page, "guidedVideo", plan);
        const away = seen.map(({ time, number }) => {
          const far = Math.abs(((time * FPS) % 120) - number);
          return Math.min(far, 120 - far);
        });
        return [
          {
            name: "a paused CSS animation keeps the video at its frame",
            pass: held.every((frame) => frame === 60),
            detail: `at 2 s: frames ${held.join(", ")}`,
          },
          {
            name: "disposing a player cancels a pending exact frame",
            pass: cancelled === "AbortError",
            detail: cancelled,
          },
          {
            name: "it plays with the clock of the picture",
            pass: new Set(seen.map(({ number }) => number)).size === seen.length && Math.max(...away) <= 6,
            detail: `frames away: ${away.map((far) => far.toFixed(1)).join(" ")}`,
          },
          {
            name: "it stops with it, and goes where it is taken without being drawn for ever",
            pass: [paused.number, Math.floor((still.time * FPS) % 120)].every((frame) => Math.abs(frame - still.number) <= 1) &&
              moved.number === 60 &&
              draws === 0,
            detail: `stopped at ${paused.number} and ${still.number}; at 2 s, frame ${moved.number}; ${draws} draws after`,
          },
        ];
      }),
  };
}
