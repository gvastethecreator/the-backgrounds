# Backgrounds and effects

How a piece is written. To use one in a site, read [AGENTS.md](../AGENTS.md) instead.

One file is one piece: `backgrounds/<id>.ts` or `effects/<id>.ts`. The file name is its id, and there is no list to add it to. `bench/fixtures/lights.ts` is a small background with most kinds of control; `effects/trails.ts` is an effect with a memory.

## A background

```ts
import { defineBackground, main, palette, percent, point } from "../../engine/contract.ts";

export default defineBackground({
  label: "Dawn Pool",
  about: "A soft light that breathes in the dark.",   // for the library and its search
  family: "Light",
  version: 1,                  // raise it with any visible change
  loop: 12,                    // seconds that one turn of `uPhase` takes
  still: 4,                    // the second shown when nothing may move
  controls: {
    core: point("Core", 68, 52),                       // label, x, y
    reach: main(percent("Reach", 80, 150, 10)),        // label, default, max, min
    breath: main(percent("Breath", 10, 30)),
    colors: palette("Colors", [[0, "#05060a"], [1, "#ffb37a"]]),
  },
  variants: {                  // the first one is what a new background shows
    ember: { label: "Ember", tone: "dark", values: {} },
    whisper: { label: "Whisper", tone: "dark", values: { reach: 40 } },
  },
  glsl: `vec4 $background(vec2 uv) {
    float breath = 1. + $breath * sin(6.2831853 * uPhase);
    float far = length(centered(uv) - centered($core)) / ($reach * breath);
    return vec4($colors(ramp(far, 1., 0.)), 1.);
  }`,
});
```

- **`about`** is required, here and in effects. One short sentence in plain English that says what is seen, or what the effect does, for somebody who has not seen it. The library searches in it, so use the words a person would type and do not repeat the name.
- **Controls** (`engine/contract.ts`): `number`, `percent`, `count` (whole things), `cycles` (whole turns per loop), `choice`, `palette`, `color`, `point` (a place), `media` (a photo or a video of the person, [below](#a-photo-or-a-video)). Four to nine, palette included. Every background also has loop length, seed and brightness, and every effect its mix: do not declare them.
- **`main(…)`** marks the ones that matter most: two or three in a background and two in an effect. Easy mode shows only those.
- **In the shader** `$reach` is a `float`. `%` arrives as 0 to 1 and `°` in radians. A `color` is a `vec3`. A `point` is a `vec2` like `uv`, from the lower left corner. A `palette` is a function, `$colors(0.3)`, mixed in OKLab.
- **A `choice` is not in the shader.** Write `glsl: ({ scene }) => …` and branch in TypeScript, so that only the chosen code is exported.
- **Where something is** goes in one `point`, not in two controls for X and Y. It counts as one control. In `values` it is `core: [50, 50]`.
- **`tone`** says which text reads well on it: `dark` takes white text, `light` takes dark text.
- **`seed`** in a variant, `seed: 7`, is the composition it starts with; without it, 0. To choose one: `pnpm shot plasma --variant ember --seed 1,2,3,4`.

## An effect

The same without `family`, `loop` and `still`. The first variant is the defaults, `values: {}`. A variant only has `tone` when it is lost on the other kind of background, as white edges on a dark one: `tone: "light"` asks for a light one under it, and `bench/shot.ts` shows it there. It also says where it goes and what it costs:

```ts
place: "optics",    // warp, color, memory, focus, light, style, optics, finish: where a new one enters
cost: "medium",     // reads per pixel: light, a few or none; medium, up to some 20 or a memory; heavy, more
```

There are four classes. Start from the example of yours:

| It… | Write | Example | What the engine does |
|---|---|---|---|
| changes the color of each pixel | `glsl` | `vignette.ts` | Joins it to the step before. No pass, no read |
| moves the picture | `move` | `liquid-warp.ts` | Joins it too, however many there are in a row |
| looks around | `glsl` and `reads: { picture: "input" }` | `lens.ts` | Finishes the picture and starts a pass |
| redraws it in cells | the same, and a pass with `cell` | `pixelate.ts` | Also makes a small picture with the mean of each cell |

- **`glsl`** defines `vec4 $effect(vec4 color, vec2 uv)`, the new color of that pixel. With `reads`, `texture($picture, uv)` reads any other place.
- **`move`** defines `vec2 $move(vec2 uv)`: from where to take what is shown at `uv`. What falls outside is mirrored. An effect may have both, as a glass that bends and shines: it moves first.
- **The mix** is of the system. It fades a `glsl` and shortens the way of a `move`. A half faded picture over itself looks double, so **a `glsl` that moves things applies the mix itself**: multiply what it moves by `$mix`, as `lens.ts` does. Using `$mix` turns the fade off.
- **Cells:** `cell: ({ size }) => [size, size]`, in CSS pixels. `meanLight` averages the picture in the small pass; `cellPlace` says in the final step in which cell a pixel is, and `texelFetch($cells, ivec2(place), 0)` reads it.
- **Wide blur:** `passes: pyramid({ levels, first, wide })` and read `up0`. See `lib/pyramid.ts` and `bloom.ts`. Do not blur with many reads.

## A photo or a video

```ts
controls: {
  photo: media("Image or video"),                 // starts empty
  focus: point("Focus", 50, 50),                  // what stays in sight when it is cut
},
glsl: `vec4 $background(vec2 uv) {
  return texture($photo, cover(uv, $photoSize(), $focus));
}`,
```

- **`$photo`** is a `sampler2D` in every pass and in the final step, without writing it in `reads`. It is already upright, in linear light, multiplied by its opacity and with its smaller sizes, so it is read like any other picture. `$photoSize()` is its size in pixels. The code is the same for a photo and for a video, and the piece does not know which one it has.
- **Always through `cover` or `contain`**, which never stretch it. What `contain` leaves outside is up to you: `within` says how much of a pixel is inside.
- **A photo may be transparent.** Put something behind it, or return its opacity.
- **Out of focus** is `haze($photo, at, 0.1)`: nine reads, however wide. It is not worth a pass, unless you read it many times.
- **While there is no file** there is a drawing of the engine in its place, with hills at dawn. You do not have to do anything, and the sheets show it.
- **As one scene of several**, write a `choice` and branch, so that only a scene that reads the file carries the code for it: `bench/fixtures/pane.ts`. Give that scene a variant of its own, or the check never weighs it.
- **With a video** the loop lasts what the video does, and a pass with `once` is drawn every frame. With a photo it is still drawn once.
- **Weight:** the 10 KB do not count the file, but they do count the code that reads it, some 1.7 KB with gzip.

`your-image.ts` is the whole example.

## Passes and memory

Both can draw smaller or slower things first:

```ts
passes: [{ name: "street", size: 270, glsl: `vec4 $main(vec2 uv) { … }` }],
reads: { street: "street" },   // then `texture($street, uv)` in the final step
```

- `size` is texels on the short side; without it, all of them. Use small passes for what is blurred anyway.
- `once: true` is for what is costly and still, such as the veins of a marble. It is drawn again only when one of its values or the size changes. It cannot use the clock nor the inputs.
- A pass that reads itself remembers. Give it `memory: "frame"` to follow the picture (`$<sampler>Age` is the seconds since it was written), and say in `settle` how many seconds of the past still show. Or `memory: { rate, warmup }` for a simulation: `uStep` counts its steps and step 0 must start it.

## What is there

| Name | What it is |
|---|---|
| `uv` | 0 to 1, from the lower left corner. For positions: they hold on a phone |
| `centered(uv)` | The same in short sides, 0 in the middle. For shapes: circles come out round |
| `uFrame` | The picture in short sides: `(1.78, 1)` on a wide screen, `(1, 2.17)` on a phone |
| `uTexel` | One pixel of what is being drawn, in short sides. For smooth edges |
| `uPx` | One CSS pixel, in short sides. For lines and grain: `$width * uPx`, with the control in `px` |
| `uSize` | What is being drawn, in pixels. Rarely needed |
| `uPhase` | 0 to 1, one turn per loop. The only clock |
| `uPointer` | `xy` like `uv`, and `z` how much it is there, 0 to 1. Already smooth |
| `uScroll` | 0 to 1: how much of its own height the background has left behind. Already smooth |
| `uLoop` | Seconds that the loop lasts. For a rate: `floor(uPhase * round($rate * uLoop))` closes |
| `uValue` | `x` is a number that the page gives and `y` is 1 if it has given it: `mix($time, uValue.x, uValue.y)`. The page writes `player.inputs.value = 0.7`. With `clock: ({ follow }) => follow === "clock"` in the background, it is the hour of whoever looks, 0 to 24, while it plays |
| `$seed(3)` | Random bits for one use. Give each use its own number |

`lib/` has GLSL functions. Call them by their name, without importing anything: a shader carries only the ones it calls. The comment over each one says what it takes.

| For | File: functions |
|---|---|
| Chance | `hash`: `hash`, `hashCell(cell, seed)`, `random1`, `random2`, `random3`. `blue`: `blueNoise` |
| Noise | `noise`: `noise2`, `noiseSlope`, `fbm2`, `stir` (whirls that fold a liquid into threads) |
| Clean edges and lines | `edge`: `ramp`, `edge`, `line`, `detailFade`. `stroke`: `stroke`, `over`. `curve`: `curve` |
| Color | `color`: `luma`, `mixOklab`, `toOklab`, `fromOklab`. `spectrum`: `spectrum`. `ink`: `inkCover`, `inkColor` |
| Places | `frame`: `centered`, `mirror`. `ground`: `ground` (a floor in perspective). `bend`: `unroll` |
| Tilings | `cells`: `cellPlace`, `cellUv`, `meanLight`. `hexagon`: `hexagon`, `hexagonId`, `hexagonBorder`. `mosaic`: `mosaicPiece`, `mosaicBorder`, `mosaicSplit` |
| Blurred shapes, by formula | `soft`: `softEdge`, `softBand`, `softDisc`, `softBar`, `softArch`, `bokeh` |
| Shapes that join as drops | `merge`: `mergeNone`, `mergeAdd`, `mergeOver` |
| Light on things | `light`: `pieceNormal`, `pieceLight`. `studio-light`: `softBox`, `studioLight`. `sun`: `sunEdge`, `sunStrip`, `sunSlats`. `scatter`: `scatter` |
| Sky, water, cloth, glass | `sky`: `sky`, `sunlight`. `stars`: `stars`. `waves`: `waves`, `waveOf`. `sheet`: `foldedSheet`. `flute`: `flute` |
| Print and paper | `grain`: `fineGrain`. `spray`: `spray`. `glyph`: `glyph` |
| Pictures | `media`: `cover`, `contain`, `within`, `haze`. `pyramid`: `shrink`, `spread` |

These are TypeScript, so they do have to be imported. They write GLSL or passes for you:

| Import | From | Gives |
|---|---|---|
| `pyramid()`, `shrinking()` | `lib/pyramid.ts` | The passes of a wide blur, or only those that make the picture smaller. With `SIX` and `SOFTENED`, a blur that changes from place to place |
| `ribbon()`, `shadowOf()` | `lib/ribbon.ts` | A ribbon that folds over itself, and its shadow |
| `areaOf()` | `lib/area.ts` | Where in the picture an effect works: a side, the center, the edges |
| `signsOf()` | `lib/glyph.ts` | A set of letters or marks, for `glyph` |

If one is missing, write it in your file, with `$`. `lib/` belongs to all: two pieces that need the same thing are the reason to move it there. A piece never imports another one.

## Rules that already cost a bug

1. Every function and constant outside a function starts with `$`. Names inside a function do not need it, but must not be those of a library function.
2. Colors are linear light multiplied by their opacity, and may go above 1. Never convert to sRGB, tone map or dither: the last step does it once.
3. The loop closes only with whole turns of `uPhase`: `sin(6.2831853 * n * uPhase)`, or `turn` in the noises. What slides must arrive where it started. `fract(uPhase * 1.5)` jumps.
4. No pixels. Lengths are fractions of the short side, positions fractions of the picture, and only lines and grain use `uPx`. Otherwise the 4K export is another picture.
5. An edge is soft over a part of its own size, or one pixel wide and centered on it (`edge`, `line`). One that grows outwards by a pixel changes the size of things with the resolution.
6. `edge` needs a signed distance. Clipped with `max(d, 0.)`, everything outside sits on the edge.
7. Pass `footprint` to the noises: `uTexel` times whatever multiplies `p`. Detail finer than a pixel sparkles.
8. `ramp(x, from, to)` and not `smoothstep` with its limits swapped, which GLSL does not define.
9. `vec2 cell = floor(p), local = p - cell`, not `fract(p)`: compilers round them differently.
10. Mix thin bright details in linear light, with `mix`. A pixel wider than the detail averages light, and any other mix changes its tone with the size.
11. Names that GLSL or Direct3D reserve do not compile, or only fail on Windows: `half`, `smooth`, `flat`, `sample`, `filter`, `patch`, `cast`, `long`, `out`. No `#define` either: the code is joined in one line. Use `const`.
12. In a loop inside another, Direct3D can take a variable that starts at 0, 1 or 64 for a whole number and drop its decimals. Start it at `1e-9`, or write the inner loop out.
13. Do not keep points in an array to read them again. Working them out each time was faster.
14. What is the same for the whole picture and costs a loop does not go in each pixel. Work it out in a pass of one row, or think of another way.
15. Direct3D can unroll a loop with a fixed bound and take minutes to compile it. If startup is slow, try a bound known only at runtime and measure again with a cold cache.

## What makes a good one

- Text goes on top. Leave a calm area, give the weight to one side, and say with `tone` which text it takes.
- Think of a phone in portrait: the side edge is 0.23 heights from the middle. Look at the sheet.
- No veil for the text inside a background: that is an effect.
- One idea, large, before many small ones that fill everything alike.
- If it answers to the pointer, a `Pointer` control from 0 to 100 %, 0 by default.

## Clean origin

Nothing from Shadertoy, and no code without a clear license. What comes from outside is noted in the file with its author, address and license, and in `THIRD_PARTY_NOTICES.md`.

## Look and check

The first time, `pnpm exec playwright-core install --only-shell chromium`. `--video` needs `ffmpeg`.

```bash
pnpm shot plasma                            # one picture
pnpm shot plasma --variant all              # every variant, on a desktop and on a phone
pnpm shot plasma --variant ember --video    # one loop in WebM
pnpm shot bloom --variant all --over plasma:ember   # every variant of an effect, over a background
pnpm shot your-image --set file=photo.jpg   # with a photo of yours
pnpm check plasma                           # compiles, weight, loop, controls that do nothing
```

Pictures go to `shots/<id>/`, in the folder that `BENCH_DIR` says or, without it, in `the-backgrounds` among the temporary files of the system. The other options are at the top of `bench/shot.ts`. All of them wait for their turn on the graphics card, so several can run at once. **Look at the sheet and the video:** the check cannot tell a good picture from a bad one.

It fails if the export of the heaviest variant passes 10 KB with gzip, without counting the file of the person, if the loop jumps or nothing moves, if a control never changes the picture, or if `main()` does not mark two or three controls, two in an effect. It does not measure speed.
