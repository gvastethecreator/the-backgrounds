/**
 * `node bench/engine.ts`: what protects the player, the compiler and what the effects are made of. Run it after touching `engine/`.
 * With names, only those tests: `node bench/engine.ts loop change`.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, JSHandle, Page } from "playwright-core";
import { compile, type CompileOptions } from "../engine/compile/compile.ts";
import { defineEffect, type Effect, type Value } from "../engine/contract.ts";
import { exportHtml, playerOf } from "../engine/export/html.ts";
import { buildPlayers, NUMBERS } from "../engine/export/player.ts";
import type { Player } from "../engine/player/mount.ts";
import aurora from "../shaders/backgrounds/aurora.ts";
import bands from "../shaders/backgrounds/color-bands.ts";
import plasma from "../shaders/backgrounds/plasma.ts";
import bloom from "../shaders/effects/bloom.ts";
import lens from "../shaders/effects/lens.ts";
import warp from "../shaders/effects/liquid-warp.ts";
import pixelate from "../shaders/effects/pixelate.ts";
import trails from "../shaders/effects/trails.ts";
import vignette from "../shaders/effects/vignette.ts";
import { bundlePage, launch, open, run } from "./browser.ts";
import broken from "./fixtures/broken.ts";
import lamp from "./fixtures/lamp.ts";
import library from "./fixtures/library.ts";
import lights from "./fixtures/lights.ts";
import reaction from "./fixtures/reaction.ts";
import steady from "./fixtures/steady.ts";
import stone from "./fixtures/stone.ts";
import { withGpu } from "./gpu.ts";
import { gzipped, inspect, kb } from "./inspect.ts";
import { mediaTests } from "./media.ts";
import type { Gap } from "./page.ts";
import { sceneOf } from "./pieces.ts";

/** Moves the picture with a memory that does not look at it, and also adds light. */
const wave = defineEffect({
  label: "Wave",
  about: "A wave across the picture.",
  version: 1,
  place: "warp",
  cost: "light",
  controls: {},
  variants: { only: { label: "Only", values: {} } },
  passes: [
    {
      name: "wave",
      size: 64,
      memory: { rate: 30, warmup: 10 },
      reads: { wave: "wave" },
      glsl: `vec4 $main(vec2 uv) {
        float push = .5 + .5 * sin(6.2831853 * uv.x + .1 * uStep);
        return vec4(uStep < .5 ? push : mix(texture($wave, uv).r, push, .1));
      }`,
    },
  ],
  reads: { wave: "wave" },
  move: `vec2 $move(vec2 uv) { return uv + vec2(0., .2 * texture($wave, uv).r); }`,
  glsl: `vec4 $effect(vec4 color, vec2 uv) { color.r += .1 * texture($wave, uv).r; return color; }`,
});

const backgrounds = { lights, steady, lamp, reaction, stone, aurora, bands, plasma };
const effects = { bloom, trails, vignette, warp, lens, pixelate, wave };

/** An effect as the tests write it: its name, its values and, when needed, its id and mix. */
type Chain = [
  effect: keyof typeof effects,
  values?: Record<string, Value>,
  extra?: { id?: string; mix?: number },
][];

const planOf = (
  name: keyof typeof backgrounds,
  chain: Chain = [],
  options?: CompileOptions,
  own: Record<string, Value> = {},
) =>
  compile(
    sceneOf(name, backgrounds[name], undefined, own, chain.map(([effect, values, extra]) => ({
      id: effect,
      definition: effects[effect] as Effect,
      ...(values && { values }),
      ...extra,
    }))),
    options,
  );

const FULL: Chain = [["trails"], ["bloom"], ["vignette"]];
const LONG: Chain = [["trails", { length: 0.6, zoom: 25, spin: 40, softness: 0.6 }], ["bloom"]];

interface Row {
  name: string;
  pass: boolean;
  detail: string;
}
type Test = (page: Page, browser: Browser) => Promise<Row[]>;

const said = ({ p99, max, over }: Gap) =>
  `99 % within ${p99}/255, worst ${max}, ${(over * 100).toFixed(2)} % over 2`;
const close = (name: string, gap: Gap, extra = ""): Row => ({
  name,
  pass: gap.p99 <= 2,
  detail: said(gap) + extra,
});

const [players, stepped, shared, both, code] = await Promise.all([
  buildPlayers(), buildPlayers({ steps: true }), buildPlayers({ shared: true }),
  buildPlayers({ steps: true, shared: true }), bundlePage(),
]);

const rate = (title: string, plan: ReturnType<typeof planOf>, end: number): Test => async (page) =>
  Object.entries(await run(page, "rates", plan, end)).map(([other, gap]) =>
    close(`same second at 60 fps and at ${other}, ${title}`, gap),
  );

/** Opens an export from disk with no network, lets it play, stops it and reads what it shows. */
async function exported(browser: Browser, html: string) {
  const folder = mkdtempSync(join(tmpdir(), "backgrounds-"));
  const path = join(folder, "export.html");
  writeFileSync(path, html);
  const context = await browser.newContext({ viewport: { width: 640, height: 360 }, offline: true });
  try {
    const page = await context.newPage();
    let requests = -1;
    page.on("request", () => requests++);
    page.on("pageerror", (error) => console.error("export:", error.message));
    await page.goto(pathToFileURL(path).href);
    await page.evaluate("player.ready");
    // Trails are made of the pictures that were drawn. A stall of the machine leaves its mark in them for
    // as long as they remember, 2 s, as the empty start does; without one there is nothing to forgive.
    const smooth = await page.evaluate(
      () =>
        new Promise<boolean>((done) => {
          const start = performance.now();
          let before = start;
          let since = start;
          const look = (now: number) => {
            if (now - before > 40) since = now;
            before = now;
            if (now - since > 2500) done(true);
            else if (now - start > 20_000) done(false);
            else requestAnimationFrame(look);
          };
          requestAnimationFrame(look);
        }),
    );
    if (!smooth) throw new Error("This machine is too busy: in 20 s it did not play 2.5 s without a stall.");
    const handle = (await page.evaluateHandle("player")) as JSHandle<Player>;
    const shown = await handle.evaluate((player) => {
      player.pause();
      player.draw(player.time);
      const gl = player.canvas.getContext("webgl2")!;
      const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const data = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
      let text = "";
      for (let i = 0; i < data.length; i += 8192) {
        text += String.fromCharCode(...data.subarray(i, i + 8192));
      }
      return { time: player.time, picture: btoa(text) };
    });
    return { ...shown, requests };
  } finally {
    await context.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

const tests: Record<string, Test> = {
  rates: rate("three effects", planOf("lights", FULL), 3),
  ratesLong: rate("long turning trails", planOf("lights", LONG), 5),
  ratesReaction: rate("a simulation and trails", planOf("reaction", [["trails"]]), 2),

  export: async (page, browser) => {
    const rows = [];
    for (const [title, plan] of [
      ["three effects", planOf("lights", FULL)],
      ["a simulation and Bloom", planOf("reaction", [["bloom"]])],
    ] as const) {
      // On a busy machine it could lower its resolution, and there would be nothing to compare.
      const html = exportHtml({ plan, player: playerOf(plan, players), title, fallback: "#111", options: { adapt: false } });
      const shown = await exported(browser, html);
      const gap = await run(page, "against", plan, shown.time, shown.picture);
      const row = close(`an export that plays and the same scene here, ${title}`, gap, `, ${shown.requests} requests`);
      rows.push({ ...row, pass: row.pass && shown.requests === 0 });
    }
    return rows;
  },

  fusion: async (page) => {
    const rows = [];
    for (const [title, chain] of [
      ["three effects", FULL],
      ["mixed halfway", [["vignette"], ["bloom", {}, { mix: 0.6 }], ["vignette", { color: "#803010" }, { id: "second", mix: 0.5 }]]],
    ] as [string, Chain][]) {
      const gap = await run(page, "same", planOf("lights", chain), planOf("lights", chain, { fuse: false }), 2.5);
      rows.push({ ...close(`effects joined and apart, ${title}`, gap), pass: gap.max <= 2 });
    }
    // Apart, each move reads the picture again and softens it a little, so some pixels may differ.
    for (const [title, chain] of [
      ["three that move it", [["vignette"], ["warp"], ["wave"], ["warp", { speed: 2 }, { id: "second", mix: 0.5 }]]],
      ["moved, seen through a lens and in cells", [["warp"], ["lens", {}, { mix: 0.5 }], ["wave"], ["pixelate", { shape: "hexagon" }], ["vignette"]]],
    ] as [string, Chain][]) {
      const gap = await run(page, "same", planOf("lights", chain), planOf("lights", chain, { fuse: false }), 2.5);
      rows.push(close(`effects joined and apart, ${title}`, gap));
    }
    return rows;
  },

  strength: async (page) => {
    const half = planOf("lights", [["lens", { dispersion: 4, curvature: 1, edgeBlur: 2 }, { mix: 0.5 }]]);
    const less = planOf("lights", [["lens", { dispersion: 2, curvature: 0.5, edgeBlur: 1 }]]);
    const none: Chain = [["warp", {}, { mix: 0 }], ["lens", {}, { mix: 0 }]];
    return [
      close("half a Lens is a Lens of half the strength", await run(page, "same", half, less, 2)),
      close("at 0 nothing moves", await run(page, "same", planOf("lights", none), planOf("lights"), 2)),
    ];
  },

  sizes: async (page) => {
    const rows = [];
    const alone = await run(page, "scaled", planOf("lights"));
    for (const [title, chain] of [
      ["Liquid Warp", [["warp"]]],
      ["Lens", [["lens", { dispersion: 4, curvature: 0.5, edgeBlur: 2 }]]],
      ["Pixelate", [["pixelate"]]],
      ["Pixelate in hexagons", [["pixelate", { shape: "hexagon", size: 28, gap: 8, relief: 0.6 }]]],
      ["Pixelate in glass", [["pixelate", { shape: "glass", size: 56, gap: 4 }]]],
    ] as [string, Chain][]) {
      const gap = await run(page, "scaled", planOf("lights", chain));
      rows.push({
        name: `the same look at 720 lines and at 4K, ${title}`,
        pass: gap.p99 <= 2 && gap.tile <= alone.tile + 2,
        detail: `${said(gap)}, worst part of the picture ${gap.tile.toFixed(1)} (${alone.tile.toFixed(1)} without the effect)`,
      });
    }
    return rows;
  },

  adapts: async (page) => {
    const rows: Row[] = [];
    const plan = planOf("lights");
    for (const [title, device, options, quality, fps] of [
      ["a device that can stays as it is", { beat: 16.7, cost: 10 }, {}, 1, 60],
      ["one that cannot goes down a step", { beat: 16.7, cost: 28 }, {}, 0.75, 60],
      ["a slow one goes down two", { beat: 16.7, cost: 45 }, {}, 0.6, 60],
      ["a very slow one also draws half the times", { beat: 16.7, cost: 65 }, {}, 0.6, 30],
      ["a screen of 30 is not a slow device", { beat: 33.4, cost: 10 }, {}, 1, 30],
      ["30 at most when asked, on a screen of 144", { beat: 6.94, cost: 5 }, { maxFps: 30 }, 1, 29],
    ] as const) {
      const seen = await run(page, "adapts", plan, device, options);
      rows.push({
        name: title,
        pass: Math.abs(seen.quality - quality) < 0.01 && Math.abs(seen.fps - fps) <= 3,
        detail: `${Math.round(seen.quality * 100)} % of the resolution, ${seen.fps.toFixed(0)} per second`,
      });
    }
    return rows;
  },

  button: async (page) => {
    const seen = await run(page, "button", planOf("lights"));
    return [{
      name: "the pause button stops it, goes on and leaves with it",
      pass: seen.paused === 0 && seen.back > 0 && seen.names.map((name) => name.split(" ")[0]).join() === "Pause,Play,Pause" && seen.left === 0,
      detail: `${seen.names.join(", ")}; draws ${seen.paused} and ${seen.back}`,
    }];
  },

  once: async (page) => {
    const steps: Record<string, Value>[] = [{}, { tone: 80 }, { tone: 80, grain: 60 }];
    const [plan, tone, grain] = steps.map((own) => planOf("stone", [], {}, own));
    const { result, unset, hour, given } = await run(page, "once", plan!, tone!, grain!);
    const now = new Date();
    const late = Math.abs(hour - now.getHours() - now.getMinutes() / 60);
    return [
      {
        name: "a pass drawn once is drawn again only for its values and the size",
        pass: Object.values(result).join() === "2,1,1,2,2,1",
        detail: Object.entries(result).map(([when, count]) => `${when} ${count}`).join(", "),
      },
      {
        name: "the page gives a number, and the clock gives the hour only while it plays",
        pass: unset && Math.min(late, 24 - late) < 0.05 && given > 0.5,
        detail: `hour ${hour.toFixed(2)}, ${(given * 100).toFixed(0)} % of the picture changes`,
      },
    ];
  },

  loop: async (page) => {
    const even = await run(page, "lap", planOf("steady", [["trails", { zoom: 0 }]]));
    const real = await run(page, "lap", planOf("lights", FULL));
    return [
      {
        name: "from the last frame of a loop to the first, at an even pace",
        pass: even.seam <= 1.05 && even.unsettled.p99 > 2,
        detail: `${even.seam.toFixed(3)} times the mean step`,
      },
      close("a turn later, the same picture, three effects", real.around),
    ];
  },

  halo: async (page) => {
    const [plain, lit] = [planOf("lamp"), planOf("lamp", [["bloom"]])];
    const small = await run(page, "halo", plain, lit, [1280, 720]);
    const large = await run(page, "halo", plain, lit, [2560, 1440]);
    const worst = Math.max(...small.map((part, i) => Math.abs(large[i]! / part - 1)));
    return [{
      name: "the halo of Bloom at 720 and at 1440 lines",
      pass: worst <= 0.02,
      detail: `its size changes ${(worst * 100).toFixed(2)} %`,
    }];
  },

  change: async (page) => {
    const main: Chain[number] = ["trails", { length: 0.5 }, { id: "main" }];
    // Mixed at 0 it does not show, but its memory is there to be confused with the other.
    const other: Chain[number] = ["trails", { length: 2, spin: 90 }, { id: "other", mix: 0 }];
    const swapped: Chain = [
      ["trails", main[1]!, { id: "other" }],
      ["trails", other[1]!, { id: "main", mix: 0 }],
    ];
    const rows = [];
    for (const [title, before, after, size, later] of [
      ["two Trails change places", [other, main], [main, other]],
      ["the Trails in front goes away", [other, main], [main]],
      ["Bloom behind it goes away", [main, ["bloom"]], [main]],
      ["the canvas grows, a quarter of a second later", [main], [main], [800, 450], 15],
      ["the canvas shrinks, a quarter of a second later", [main], [main], [480, 270], 15],
    ] as [string, Chain, Chain, [number, number]?, number?][]) {
      const gap = await run(page, "change", planOf("lights", before), planOf("lights", after), size, later);
      rows.push(close(`a trail stays when ${title}`, gap));
    }
    const wrong = await run(page, "change", planOf("lights", [other, main]), planOf("lights", swapped));
    return [...rows, { name: "a trail given to another effect is noticed", pass: wrong.p99 > 2, detail: said(wrong) }];
  },

  idle: async (page) => {
    const dragged = Array.from({ length: 40 }, (_, i) =>
      planOf("lights", [...FULL.slice(0, -1), ["vignette", { amount: i / 40 }]]),
    );
    const seen = await run(page, "idle", planOf("lights", FULL), dragged);
    return [
      {
        name: "nothing is drawn out of sight, in a hidden tab or on pause",
        pass: seen.inSight > 0 && seen.back > 0 && seen.away + seen.hiddenTab + seen.paused === 0,
        detail: `draws in half a second: ${seen.inSight} in sight, ${seen.away} away, ${seen.hiddenTab} hidden, ${seen.paused} paused, ${seen.back} back`,
      },
      {
        name: "a value that changes on every frame does not hold the time back",
        pass: Math.abs(seen.pace - 1) < 0.1,
        detail: `${seen.pace.toFixed(2)} times the pace of the clock`,
      },
    ];
  },

  reduced: async (_, browser) => {
    const page = await open(browser, code, { reducedMotion: "reduce" });
    const seen = await run(page, "reduced", planOf("lights", FULL));
    await page.context().close();
    const row = close("reduced motion shows its still picture and stops", seen, `, ${seen.draws} draws after it`);
    return [{ ...row, pass: row.pass && seen.draws === 0 && seen.shown && seen.nothingToPause }];
  },

  replaced: async (page) => [
    close("ready waits for the plan that replaced the first", await run(page, "replaced", planOf("stone"), planOf("lights"))),
  ],

  follows: async (page) => {
    const seen = await run(page, "follows", planOf("lights"));
    const [x, y, presence] = seen.there as [number, number, number];
    const near = (value: number, wanted: number) => Math.abs(value - wanted) < 0.02;
    return [{
      name: "it follows the pointer and the scroll after the element was hidden",
      pass: seen.before === 0 && near(x, 0.75) && near(y, 0.75) && near(presence, 1) && near(seen.after, 0) && near(seen.scroll, 0.5),
      detail: `at ${x.toFixed(2)}, ${y.toFixed(2)}, there ${presence.toFixed(2)}, gone ${seen.after.toFixed(2)}, scrolled ${seen.scroll.toFixed(2)}`,
    }];
  },

  shared: async (page) => {
    const plans = [
      planOf("lights", FULL), planOf("lamp"), planOf("steady"), planOf("stone"),
      planOf("reaction"), planOf("plasma", [["wave"]]), planOf("aurora", [["lens"]]), planOf("bands", [["pixelate"]]),
    ];
    const rows = [];
    for (const count of [2, 8]) {
      for (const same of [true, false]) {
        const selected = plans.slice(0, same ? 1 : count);
        const script = count === 2 ? undefined : same ? both.plain : both.media;
        const worst = await run(page, "sharedViews", selected, count, script);
        rows.push({
          name: `${count} views of ${same ? "one plan" : "different plans"} share programs, drop one and recover`,
          pass: worst === 0, detail: `largest channel difference ${worst}`,
        });
      }
    }
    return rows;
  },
  steps: async (page) => {
    const seen = await run(page, "guided", planOf("lights", [["bloom"], ["vignette"]]));
    const near = [seen.late, seen.ahead, seen.back].every((gap) => gap < 0.1);
    const built = await run(page, "guided", planOf("lights", FULL), stepped.plain);
    const without = await run(page, "guided", planOf("lights", FULL), players.plain);
    return [
      {
        name: "the player of an export only does it if it was built with `steps`",
        pass: Math.max(built.late, built.ahead, built.back) < 0.1 && built.end === 3 && without.ahead > 0.5,
        detail: `${(built.ahead * 1000).toFixed(0)} ms away with them, ${(without.ahead * 1000).toFixed(0)} without`,
      },
      {
        name: "it goes with the CSS animations of the page, also if it was ready later or they jump",
        pass: near && seen.alone > 0.3,
        detail: `${[seen.late, seen.ahead, seen.back].map((gap) => (gap * 1000).toFixed(0)).join(", ")} ms away, and alone ${seen.alone.toFixed(2)} s in half a second without them`,
      },
      {
        name: "it follows an animation played again after it ended",
        pass: seen.replay < 0.1 && built.replay < 0.1,
        detail: `seconds away: ${seen.replay.toFixed(2)}, exported ${built.replay.toFixed(2)}`,
      },
      {
        ...close("it stands still where they end", seen.picture, `, at ${seen.end} s, ${seen.after} draws after it`),
        pass: seen.picture.p99 <= 2 && seen.end === 3 && seen.after === 0,
      },
    ];
  },

  leaves: async (page) => {
    const rows: Row[] = [];
    for (const [who, script] of [
      ["one", undefined], ["and one of an export", players.plain], ["and one with shared programs", both.media],
    ] as const) {
      const seen = await run(page, "leaves", planOf("lights", FULL), script);
      rows.push({
        name: `${who} that goes away while its programs are prepared waits for them`,
        pass: seen.left === 0 && !seen.early && seen.lost,
        detail: `context ${seen.early ? "lost" : "kept"} meanwhile, ${seen.lost ? "lost" : "kept"} after`,
      });
    }
    return rows;
  },

  numbers: async (page) => {
    const wrong = await run(page, "misnamed", NUMBERS);
    return [{
      name: "the numbers of WebGL in the exports are those of the browser",
      pass: !wrong.length,
      detail: wrong.length ? wrong.join(", ") : `${Object.keys(NUMBERS).length} names`,
    }];
  },

  mounts: async (page) => {
    const seen = await run(page, "mounts", planOf("lights", FULL), 50);
    return [{
      name: "50 players come and go and another one goes on",
      pass: seen.lost === 0 && seen.left === 0 && !seen.keeperLost && seen.alive > 0,
      detail: `${seen.lost} contexts lost, ${seen.left} canvases left`,
    }];
  },

  recovery: async (page) => {
    const rows = [];
    for (const [title, plan] of [
      ["three effects", planOf("lights", FULL)],
      ["a simulation", planOf("reaction")],
    ] as const) {
      const seen = await run(page, "recovery", plan);
      rows.push({ ...close(`a lost context comes back the same, ${title}`, seen), pass: seen.lost && seen.p99 <= 2 });
    }
    return rows;
  },

  library: async (page) => {
    const found = await inspect(page, "library", library, players);
    return [{
      name: "the shared functions compile, move and close",
      pass: found.every(({ pass }) => pass),
      detail: found.map(({ detail }) => detail).join("; "),
    }];
  },

  check: async (page) => {
    const found = await inspect(page, "broken", broken, players);
    const failed = found.filter(({ pass }) => !pass).map(({ check }) => check);
    const controls = found.find(({ check }) => check === "controls")!.detail;
    const wrong = { ...broken, glsl: "vec4 $background(vec2 uv) { return nothing; }" };
    const rejected = await inspect(page, "wrong", wrong, players);
    return [{
      name: "the check of the shaders notices a broken one",
      pass: failed.join() === "loop,controls,main" && controls.endsWith("nothing: idle") && !rejected[0]!.pass,
      detail: found.concat(rejected).filter(({ pass }) => !pass).map(({ detail }) => detail).join("; "),
    }];
  },
};

Object.assign(tests, mediaTests(players, code));

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !tests[name]);
if (unknown.length) throw new Error(`No test is called ${unknown.join(", ")}. There are: ${Object.keys(tests).join(", ")}.`);
const waiting = Object.entries(tests).filter(([name]) => !asked.length || asked.includes(name));

const rows: Row[] = [];
const report = (row: Row) => {
  rows.push(row);
  console.log(`${row.pass ? "ok  " : "FAIL"} ${row.name}: ${row.detail}`);
};

await withGpu(async () => {
  const browser = await launch();
  try {
    if (!asked.length) {
      for (const [title, player] of [
        ["the player weighs", players.plain],
        ["and with what reads files,", players.media],
        ["with `steps`,", stepped.plain],
        ["with steps and files,", stepped.media],
        ["with shared programs,", shared.plain],
        ["with shared programs and files,", shared.media],
        ["with steps and shared programs,", both.plain],
        ["with steps, shared programs and files,", both.media],
      ] as const) {
        const size = gzipped(player);
        report({ name: `${title} 6 KB at most`, pass: size <= 6144, detail: `${kb(size)} with gzip` });
      }
      const page = await open(browser, code);
      const same = JSON.stringify(await run(page, "players")) === JSON.stringify(players);
      report({ name: "`virtual:player` gives those same players", pass: same, detail: same ? "same text" : "another text" });
      await page.context().close();
    }
    const work = async (waiting: [string, Test][]) => {
      for (let next = waiting.shift(); next; next = waiting.shift()) {
        const [name, test] = next;
        const page = await open(browser, code);
        const found = await test(page, browser).catch((error: Error): Row[] => [
          { name, pass: false, detail: error.message.split("\n")[0]! },
        ]);
        await page.context().close();
        found.forEach(report);
      }
    };
    // What plays at its own pace goes alone: the other pages would make it stall.
    await work(waiting.filter(([name]) => name === "export"));
    // A few pages at a time: other programs use the processor too.
    const rest = waiting.filter(([name]) => name !== "export");
    await Promise.all(Array.from({ length: 4 }, () => work(rest)));
  } finally {
    await browser.close();
  }
});

const failed = rows.filter(({ pass }) => !pass).length;
console.log(`${rows.length - failed} of ${rows.length} pass`);
process.exitCode = failed ? 1 : 0;
