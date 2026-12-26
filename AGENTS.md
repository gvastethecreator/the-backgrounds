# Guide for agents

the-backgrounds: animated WebGL2 backgrounds and effects, the engine that compiles, plays and exports them, and the package that carries them. TypeScript, GLSL ES 3.00, React only in the components of the package.

## Start from the task

| Task | Do | Read |
|---|---|---|
| Put a background in a project, with values that can change | [Use the package](#use-the-package) | [package/README.md](package/README.md) |
| Add effects to it | Pass an ordered list of `effects` | [the same](package/README.md#with-effects) |
| One file with nothing to install | Export it at <https://backgrounds.gvaste.dev>, or [write the file from Node](#write-the-file-from-node) | [docs/player.md](docs/player.md) |
| Change the values of an effect while the page runs | Replace the list in props, `player.set` or the JSON attribute | [Examples](package/README.md#with-effects) |
| Play, edit or export scenes in a program | Install it and use its entries | [README.md](README.md#in-a-program-of-your-own) |
| Change a file that was already exported | Nothing from here is needed | [docs/player.md](docs/player.md#change-an-exported-file) |
| Take only the GLSL to another engine | Export "GLSL only", or `exportGlsl` | `engine/export/glsl.ts` |
| Add or change a background or an effect | [Add a piece](#add-a-piece) | [shaders/README.md](shaders/README.md), then the most similar piece |
| Reuse one GLSL function | Copy it from `shaders/lib/`, with the ones it calls | [its table](shaders/README.md#what-is-there) |
| Change the package | Run `pnpm test` and `pnpm package` after | `package/src/`, `package/generate.ts` |
| Change the player or the compiler | Run `pnpm bench` and `pnpm package` after | `engine/contract.ts`, `engine/player/plan.ts` |

To find a piece by what it looks like, search `about:` in `shaders/backgrounds/` and `shaders/effects/`: each one says in a sentence what is seen. The file name is the id.

Before copying code, read [what the license asks](#what-the-license-asks).

## Map

| Folder | What it has | May import |
|---|---|---|
| `shaders/backgrounds/`, `shaders/effects/` | One file per piece: its controls, its variants and its GLSL | `engine/contract.ts`, `shaders/lib/`. Never another piece |
| `shaders/lib/` | GLSL functions shared by the pieces. `glyphs/` and `blue-noise/` are tables they use, each made by its `build.ts` | the same |
| `shaders/catalog.ts` | Every piece by its id. It finds the files by itself | the pieces, the types of `project/catalog.ts` |
| `engine/contract.ts` | The types of a piece and the functions that declare it: `defineBackground`, `percent`, `palette`… | the types of `engine/player/plan.ts` |
| `engine/compile/` | `compile(scene)` turns pieces and values into a plan: plain data | the contract, `shaders/lib/` |
| `engine/player/` | `mount(element, plan)` plays a plan. No dependencies. Every exported page carries it | nothing else |
| `engine/export/` | From a plan to HTML, script, React, GLSL, image and video. `player.ts` is the only file that needs Vite and Node | `engine/` |
| `engine/media/` | Reads and cuts the photos and videos that a person brings | `engine/` |
| `project/` | The file that saves a scene: its schema, how it opens and how it becomes a scene | `engine/` |
| `package/` | What is installed. `generate.ts` compiles every combination of the options of each background, `src/` is what goes with them, `modules.ts` writes the engine as JavaScript, and `build.ts` puts it all in `package/dist/` | everything except `bench/` |
| `bench/` | Commands that check pieces and take pictures of them in a hidden browser | everything except `package/` |

The way of the data: **piece + values = scene → `compile` → plan → `mount` or an export**.

## Use the package

Install from GitHub with a full commit SHA. You need access to the repository. The npm package is not available yet.

```bash
pnpm add "github:gvastethecreator/the-backgrounds#2cd458459c6d136edad7d54eec5b7d445781571b"
```

```tsx
"use client";

import { Plasma } from "the-backgrounds/react/plasma";
import bloom from "the-backgrounds/effects/bloom";

export default function Hero() {
  return (
    <section style={{ position: "relative", isolation: "isolate", minHeight: "100vh" }}>
      <Plasma variant="ember" reach={120} effects={[bloom({ strength: 0.4 })]} />
    </section>
  );
}
```

- For JavaScript, HTML, shadcn and effects, see [package/README.md](package/README.md). The CDN and shadcn commands need the public release.
- One background with its player is between 8 and 13 KB with gzip. `pnpm package` says each one.
- The names and limits of the controls are in its types: `package/dist/npm/pieces/<id>.d.ts`, or `controls` in `shaders/backgrounds/<id>.ts`.
- It has every background except those that take a photo or a video of the person. Each `the-backgrounds/effects/<id>` gives a function with typed controls, `variant` and `mix`. Only effects bring the compiler. The element loads the ones named in its JSON list.

## Make a plan

The following examples need the GitHub distribution. For local development use the Node version in `.node-version` and run `pnpm install --frozen-lockfile` with pnpm 12.

A `Scene` is one background and a list of effects, in order. Each has an `id`, any text that is unique in the scene. In `values`, whatever is missing takes its default; an unknown name throws. `variants.<name>.values` are ready-made looks. The composition that suits a variant is its `seed`: pass it too.

### Compile in the page

For what the components do not do: play a piece of your own. It weighs around 20 KB with gzip, more than a component, because the compiler goes with it.

```ts
import { catalog } from "the-backgrounds/catalog";
import { compile } from "the-backgrounds/compile";
import { mount } from "the-backgrounds/player";

const plasma = catalog.backgrounds.plasma!;
const vignette = catalog.effects.vignette!;
const planOf = (amount: number) =>
  compile({
    background: { id: "plasma", definition: plasma, values: { ...plasma.variants.ember!.values, reach: 120 }, seed: 7 },
    effects: [{ id: "vignette", definition: vignette, values: { amount }, mix: 0.8 }],
  });

const element = document.querySelector<HTMLElement>("#banner")!;
const player = mount(element, planOf(0.4));
await player.ready;
await player.update(planOf(0.8));
```

- `element` must be positioned, and `mount` throws without WebGL2.
- `catalog` brings every piece. To carry only the ones you use, copy their files, which only import `engine/contract.ts` and `shaders/lib/`, and in your copy import the contract from `the-backgrounds/contract`.

### Write the file from Node

This gives the same file as the site. Save it as `make.ts` in the root of this repository, after `pnpm install`, and run `node make.ts`:

```ts
import { writeFileSync } from "node:fs";
import { compile } from "./engine/compile/compile.ts";
import { exportHtml, playerOf } from "./engine/export/html.ts";
import { buildPlayers } from "./engine/export/player.ts";
import { exportReact } from "./engine/export/react.ts";
import plasma from "./shaders/backgrounds/plasma.ts";
import vignette from "./shaders/effects/vignette.ts";

const plan = compile({
  background: {
    id: "plasma",
    definition: plasma,
    values: { ...plasma.variants.ember!.values, reach: 120 },
    seed: 7,
  },
  effects: [{ id: "vignette", definition: vignette, values: { amount: 0.6 }, mix: 0.8 }],
});
const player = playerOf(plan, await buildPlayers());
const shared = { plan, player, title: "Ember", fallback: "#070302", pauseButton: true };
writeFileSync("ember.html", exportHtml(shared));
writeFileSync("Ember.tsx", exportReact({ ...shared, name: "Ember", section: true }));
```

- `fallback` is any CSS `background`. It shows until the first picture, and stays if there is no WebGL2. The site puts a small blurred picture there; that needs a page (`engine/export/fallback.ts`).
- `section: true` fills its parent. Without it, the background is fixed behind the whole page.
- `exportScript` and `exportGlsl`, next to these two, take almost the same options. Images and videos are only made in a browser.

### From a saved project

The site saves a project as `<name>.background.json`. This turns it into a plan, in any project that has the package from GitHub:

```ts
import { readFileSync } from "node:fs";
import { catalog } from "the-backgrounds/catalog";
import { compile } from "the-backgrounds/compile";
import { openProject, sceneOf } from "the-backgrounds/project";

const opened = openProject(readFileSync("mine.background.json", "utf8"), catalog);
if (!opened.ok) throw new Error(`The project does not open: ${opened.reason}`);
const plan = compile(sceneOf(opened.project, catalog, () => undefined)!);
```

A project does not carry the photo or the video of the person. The last argument of `sceneOf` gives its address from its id; with `undefined`, a sample drawing takes its place.

## Add a piece

1. Read [shaders/README.md](shaders/README.md) and the piece that is most like yours.
2. Write `shaders/backgrounds/<id>.ts` or `shaders/effects/<id>.ts`. There is no list to update: the catalog, the package and `bench/` find the file.
3. Run `pnpm check <id>` until every line says `ok`.
4. Run `pnpm shot <id> --variant all`, open the picture it names and look at it, also at the phone. The check does not know if it looks good.
5. Run `pnpm typecheck` and `pnpm package`.

## Commands

| Command | What it does |
|---|---|
| `pnpm typecheck` | TypeScript, everything |
| `pnpm test` | Unit tests. They need no browser |
| `pnpm package` | Writes `package/dist/`: `npm/`, what goes to npm; `modules/`, the other entries; and `r/`, the registry of shadcn. Says what each background weighs. It publishes nothing |
| `pnpm check <id>…` | Whether a piece compiles, what its export weighs, if its loop closes and which controls do nothing. Without ids, all of them |
| `pnpm shot <id>` | A picture, a sheet of variants, a video or the exported page. Options at the top of `bench/shot.ts` |
| `pnpm bench` | Tests of the player, the compiler and the exports, in a browser |

Do not run `npm publish`.

`bench/` needs, once, `pnpm exec playwright-core install --only-shell chromium`. `--video` also needs `ffmpeg` in the path. It has only been tried on Windows, where it asks for Direct3D 11. Elsewhere the browser chooses, and it may draw without the graphics card. Its pictures go to `shots/` in the folder of the `BENCH_DIR` variable or, without it, in `the-backgrounds` among the temporary files of the system.

## Rules that the code does not tell you

- **Commit `package/dist/` with the change that made it.** Whoever installs from GitHub gets those files. `pnpm package` must leave nothing to commit.
- **Never rename the id of a piece, a control, an option of a `choice` or a variant** that is already published. Saved projects and shared links have those names inside.
- **Never rename an entry of `package.json`** or what `the-backgrounds/player` gives. Other programs import them. An entry and a background cannot have the same name: the build says so.
- **In the package the names of the controls are props, attributes and types.** A background whose control has a name that the package uses, such as `variant`, `effects` or `paused`, does not build. `cell`, `clock` and `settle` travel alone, so they can only use what they receive.
- **Raise `version`** of a piece with any visible change. Whoever opens an older project is then told.
- **Node runs these files without a build.** Imports carry their `.ts`, and there is no `enum`, `namespace` or parameter property.
- **`engine/player/` travels in every export.** It has no dependencies, and must stay within 6 KB with gzip. `bench/engine.ts` measures it. The one with files, `steps` and shared programs is close to that limit. `pnpm check` measures the whole page: with Ocean it is almost at its 10 KB.
- **Everything between passes is linear light multiplied by its opacity.** Only the last step turns it into sRGB. Do not convert before.
- **The clock is `uPhase`,** 0 to 1 once per loop. Anything that moves takes whole turns of it, or the loop jumps.
- **`WITH_MEDIA`, `WITH_STEPS` and `WITH_SHARED`** are constants that the build of the exports defines, to leave out file support, CSS animation timing and shared programs. Where nobody defines them, that code is in.
- **Work of others** is named in the file that uses it and in `THIRD_PARTY_NOTICES.md`.

## What the license asks

[LICENSE.md](LICENSE.md) is what counts. Describe it as source-available.

- **Copied code** in a different project, also a commercial one, is allowed. Take `LICENSE.md` and the notices that apply of `THIRD_PARTY_NOTICES.md` along, and add this line to the documentation, the credits or the about screen of the project:

  > Built with the-backgrounds by GVASTE (https://github.com/gvastethecreator/the-backgrounds)

- **What the site exports** can go in any site, app or product, also paid ones. Keep the credits that some files have in a comment.
- **Not allowed:** to sell or share the code, the shaders or the exports on their own, as a template, a UI kit or a pack, also modified or ported to something else; nor to offer a tool or a service that is mainly a copy of this one.
- If what the user asks for falls there, say so before doing it.
