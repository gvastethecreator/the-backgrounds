# the-backgrounds by gvaste

![Six of the backgrounds: blue threads of light, northern lights, the sea under a low sun, the shadow of a window on a wall, drops of liquid metal and a folded ribbon.](docs/backgrounds.webp)

Animated backgrounds for web pages, and effects to put over them. They are drawn live with WebGL2, and each one loops without a jump.

**Try them at <https://backgrounds.gvaste.dev>.** Choose one, change its controls, add effects and export it.

## In your project

It is not on npm yet. Install it from GitHub, with the full hash of a commit so that it stays at that version:

```bash
pnpm add "github:gvastethecreator/the-backgrounds#<commit>"
```

```tsx
import { Plasma } from "the-backgrounds/react/plasma";
import bloom from "the-backgrounds/effects/bloom";

<section style={{ position: "relative", isolation: "isolate", minHeight: "100vh" }}>
  <Plasma variant="ember" reach={120} effects={[bloom({ strength: 0.4 })]} />
  <h1>Hello</h1>
</section>
```

One component for each background, with its controls as props, between 8 and 13 KB each with gzip before effects. Pass an ordered list of effects, each with its own variant, controls and mix. There is also a function for any page, an HTML element, `<the-background piece="plasma">`, and a registry for shadcn. [How to use it](package/README.md).

## In a program of your own

For a program that plays, edits or exports scenes with effects. These entries come with the installation from GitHub, and will not be in the npm package.

**To play plans, use `the-backgrounds/player`.** A plan is plain data: the shaders, their values and the order to draw them. This entry is stable: its names and what they do stay.

```ts
import { mount, type Plan, type Player, type PlayerOptions } from "the-backgrounds/player";

const player = mount(element, plan, { maxFps: 30, steps: banner });
```

With `steps`, the picture goes with the CSS animations inside of that element and stops when they do. [All the options](docs/player.md#mountelement-plan-options).

To draw several views on one WebGL2 canvas, give each plan a renderer and share a map **only within that context**. Size the canvas for the largest view. Each draw writes its lower left corner. Copy that rectangle before the next draw.

```ts
import { createRenderer, isLinked, type Programs } from "the-backgrounds/player";

const programs: Programs = new Map();
const scene = createRenderer(gl, { pointer: [0.5, 0.5, 0], scroll: 0 }, programs);
while (!scene.compile(plan)) await new Promise(requestAnimationFrame);
scene.use(plan);
scene.view("small");
scene.resize(320, 180, 1);
for (const wait of scene.draw(0)) if (wait) await wait;
scene.view("");
scene.drop("small");
```

Each view keeps its own history. Select the view and resize again before resuming a drawing. To jump in time, use `seek` in place of `draw`. Release files with `scene.media.dispose()` when done. The owner of the map deletes programs no plan needs with `gl.deleteProgram` and removes them from the map. Wait for `isLinked(gl, program)` before deleting a program or closing the context. After context loss, clear the map and recreate the renderers when the context returns.

For exports, `playerSource({ steps: true, shared: true })` in Vite or `await buildPlayers({ steps: true, shared: true })` in Node includes both features. Each is off by default. `playerOf(plan, players)` selects the script with file support when needed. The script exposes `Player.mount` and, with `shared`, also `Player.createRenderer` and `Player.isLinked`. Only the script with file support has `scene.media`.

Import `{ PALETTES, FAMILIES }` from `the-backgrounds/palettes` for the colors alone. Iterate `Object.entries(PALETTES)` in display order. Each id gives a name, tone, family and gradient stops. `FAMILIES[palette.family]` gives the family label.

| Entry | What it has |
|---|---|
| `the-backgrounds/player` | `mount`, `createRenderer`, `isLinked`, and the types `Player`, `PlayerOptions`, `Plan` and `MediaFile` |
| `the-backgrounds/compile` | `compile(scene)`: from pieces and values to a plan |
| `the-backgrounds/palettes` | `PALETTES`, `FAMILIES` and the type `Palette` |
| `the-backgrounds/catalog` | `catalog`: every background and every effect, by id |
| `the-backgrounds/contract` | The types of a piece, and what declares one: `defineBackground`, `defineEffect`, `percent`, `palette`… |
| `the-backgrounds/project` | Opens, checks, changes and saves a `.background.json`, and turns it into a scene |
| `the-backgrounds/export` | `exportHtml`, `exportScript`, `exportReact`, `exportGlsl`, `fallbackOf`, `packMedia`, `createEasel` |
| `the-backgrounds/video` | `picture` and `record`: PNG, WebP, MP4, WebM and GIF, in a worker |
| `the-backgrounds/media`, `the-backgrounds/media/video` | Read and cut the photos and videos that a person brings |
| `the-backgrounds/contrast` | How well a text reads on a picture |
| `the-backgrounds/vite` | For the configuration of Vite, not for the browser: `playerSource()`, which gives `virtual:player` to the exports, and `buildPlayers()`. Both take `{ steps: true, shared: true }` |
| `the-backgrounds/r/<id>.json` | The files that `shadcn add` takes, to serve them |

`the-backgrounds/video` starts workers from files of its own. With Vite, add the plugin `playerSource()`, or `optimizeDeps: { exclude: ["the-backgrounds"] }`, or its development server does not find them.

## What is here

- **`shaders/`**: each background and each effect, one file each. [How one is written](shaders/README.md).
- **`engine/`**: compiles them, plays them and exports them. [The player and the exported files](docs/player.md).
- **`project/`**: the file that saves a scene.
- **`package/`**: what is installed. `package/dist/` is written by `pnpm package` and is in the repository so that it can be installed from GitHub.
- **`bench/`**: checks the pieces and takes pictures of them in a hidden browser.

```bash
git clone https://github.com/gvastethecreator/the-backgrounds.git
cd the-backgrounds
pnpm install
pnpm exec playwright-core install chromium
pnpm shot plasma --variant all
```

You need Node 22.18 or later in that line, 24, or 26.15.1 or later, and pnpm 12. If you work with an agent, point it at [AGENTS.md](AGENTS.md).

## License

The code is available to read and use, under [its own license](LICENSE.md). It is not an open source license.

- **You can** use the code and what you export in your own sites, apps, games and client work, also paid ones.
- **You cannot** sell or share the code, the shaders or the exports as a product on their own, such as a template or a background pack, nor offer a tool or a service that is mainly a copy of this one.
- **If you copy code into your project,** keep the license and the [third-party notices](THIRD_PARTY_NOTICES.md) with it, and put this line in its documentation, credits or about screen:

  > Built with the-backgrounds by GVASTE (https://github.com/gvastethecreator/the-backgrounds)

This is a summary. [LICENSE.md](LICENSE.md) is what counts.
