# the-backgrounds

See the animated WebGL2 backgrounds and try their controls at <https://backgrounds.gvaste.dev>.
Each background loops without a jump and weighs between 8 and 13 KB with its player, gzipped.

## Install from GitHub

Install from GitHub with a full commit SHA. You need access to the repository. The npm package is not available yet.

```bash
pnpm add "github:gvastethecreator/the-backgrounds#2cd458459c6d136edad7d54eec5b7d445781571b"
```

After the first release, you can also use npm, the CDN or shadcn.

## Install from npm

```bash
npm install the-backgrounds
```

## React

```tsx
"use client";

import { Plasma } from "the-backgrounds/react/plasma";

export function Hero() {
  return (
    <section style={{ position: "relative", isolation: "isolate", minHeight: "100vh" }}>
      <Plasma variant="ember" reach={120} pauseButton />
      <h1>Hello</h1>
    </section>
  );
}
```

- There is one file for each background, `the-backgrounds/react/<id>`, and only the ones you import are in your page.
- It fills its parent, behind the rest: the parent needs `position: relative` and `isolation: isolate`. With `style={{ position: "fixed" }}` it goes behind the whole page.
- **Its controls are its props,** with their limits in the types. Change them at any time.
- It also works in frameworks that render on the server, such as Next, and React 18 or later in strict mode.

| Every background has | |
|---|---|
| `variant` | One of its ready-made looks. The controls go over it |
| `seed` | A whole number: another composition |
| `brightness` | 0 to 200, in percent |
| `loop` | Seconds until it repeats: more is slower |
| `paused` | |
| `pauseButton` | A button in the corner to stop it |
| `fallback` | A CSS background until the first picture, and without WebGL2. It has a color of its own if you do not say |
| `maxFps`, `maxPixels`, `adapt` | How much it may draw. It already draws less where the device cannot keep up |
| `className`, `style` | |

## Any page, without a framework

```js
import { mount } from "the-backgrounds";
import plasma from "the-backgrounds/plasma";

const player = mount(document.querySelector("#background"), plasma, { variant: "ember", reach: 120 });

player.set({ reach: 140 }); // while it plays
player.pause();
player.play();
// Call player.dispose() when you remove the element.
```

`#background` is an empty layer behind your content, and must be positioned:

```html
<div id="background" style="position: fixed; inset: 0; z-index: -1; background: #070302"></div>
```

The options go after the look: `mount(element, plasma, { reach: 120 }, { paused: true, maxFps: 30 })`. `mount` throws where there is no WebGL2: catch it and the background of the element stays.

## As an HTML element

Import the element once in your JavaScript.

```js
import "the-backgrounds/element";
```

```html
<section style="position: relative; isolation: isolate; min-height: 100vh">
  <the-background piece="plasma" variant="ember" reach="120" pause-button></the-background>
  <h1>Hello</h1>
</section>
```

- It only downloads the background that `piece` names.
- The controls are attributes, and can change at any time. A place is `core="50 50"`. The colors are written as in a CSS gradient: `colors="#070302, #d8360c 40%, #fff3d0"`.
- It has `variant`, `seed`, `brightness`, `loop`, `paused`, `pause-button`, `max-fps` and `max-pixels`. For what is seen before the first picture, give it a `background` in your CSS.
- `document.querySelector("the-background").player` has `pause()`, `play()` and `set()`, once it has arrived.

## With effects

Import one function per effect from `the-backgrounds/effects/<id>`. The list runs in order. Use any effect more than once. Each call takes its own controls, a `variant` (the first by default) and `mix` (0 to 1, default 1). Your editor lists the options and limits.

```tsx
"use client";

import { Plasma } from "the-backgrounds/react/plasma";
import bloom from "the-backgrounds/effects/bloom";
import grain from "the-backgrounds/effects/grain";

export function Sky() {
  return <Plasma style={{ position: "fixed" }} variant="ember"
    effects={[bloom({ strength: 0.4 }), grain({ mix: 0.7 })]} />;
}
```

Change the list as it plays. Without React, use the same list with `mount` and `set` on the layer above.

```js
import { mount } from "the-backgrounds";
import plasma from "the-backgrounds/plasma";
import bloom from "the-backgrounds/effects/bloom";
import grain from "the-backgrounds/effects/grain";

const player = mount(document.querySelector("#background"), plasma, {
  variant: "ember", effects: [bloom({ strength: 0.4 }), grain()],
});
player.set({ effects: [grain(), bloom({ variant: "neon" }), grain({ mix: 0.2 })] });
// player.set({ effects: [] }) removes them all.
```

With the element registered, write the list as JSON. Use `setAttribute("effects", JSON.stringify(list))` to change it. Points and palettes inside the list are arrays, as in JavaScript.

```html
<the-background piece="plasma" variant="ember" style="position:fixed"
  effects='[{"effect":"bloom","strength":0.4},{"effect":"grain"}]'></the-background>
```

The first effect loads the compiler that joins the shaders. The rest share it. A background alone uses its precompiled shaders. A component added by shadcn already accepts the same list.

### With a plan

`planOf(piece, look)` from `the-backgrounds` gives the plan for the same values as `mount`. You can also play a plan you already have, such as the value of `const plan` in an exported HTML file.

```tsx
import { Background } from "the-backgrounds/react";
import { plan } from "./plan";

<Background plan={plan} pauseButton />;
```

Without React, `mountPlan(element, plan, options)`, and `player.update(plan)` to change it. The controls are already inside a plan: to change them, go back to the site.

## Good to know

- It stops when it is out of sight or the tab is hidden, and shows a still picture to whoever asks for less motion.
- Some backgrounds answer to the pointer, if their `pointer` control is above 0.
- Browsers allow only a few of these in one page, about 16. They count while they are mounted, also out of sight.
- `piece.variants` and `piece.controls` have the names, the limits and the options of a background, for a panel of your own.
- In Point Terrain the control `style` is `pieceStyle` in React and `piece-style` in the element, because both have a `style` already.
- Your Image, which takes a photo or a video, is only on the site. A plan with it plays here.

## HTML from the CDN

This script registers the same HTML element on a page without a build step.

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/the-backgrounds@0.1.0/element.js"></script>
```

## shadcn

```bash
npx shadcn@4.24.1 add https://backgrounds.gvaste.dev/r/plasma.json
```

It adds a short file to your components, `plasma-background.tsx`, where your values go, and this package.

## License

This package has a [source-available license](../LICENSE.md). Keep the license and third-party notices with copies. You can use it in your sites, apps, games and client work, also paid ones. You cannot sell or share the backgrounds on their own, as a template, a UI kit or a pack.

Put this line in the documentation, the credits or the about screen of your project:

> Built with the-backgrounds by GVASTE (https://github.com/gvastethecreator/the-backgrounds)

What it owes to others is in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
