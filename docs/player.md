# The player and the exported files

Each standalone code export carries the same player, `engine/player/`, and a **plan**: the shaders, their values and the order of the passes. It needs WebGL2 and no library, and asks the network for nothing except a photo or video that goes next to the page.

## What can be exported

At <https://backgrounds.gvaste.dev>, Easy has HTML, Component, Image and Video. Switch to Advanced for the others and for all the options. From code, the functions of [`the-backgrounds/export` and `the-backgrounds/video`](../README.md#in-a-program-of-your-own) write the same files.

| Format | What you get | How to use it |
|---|---|---|
| HTML | One page that works alone | Put your page after `#background`, or your content inside the section |
| Component | Editable React, JavaScript or HTML that imports the [package](../package/README.md) | Install the package and use a bundler. For photos and videos use HTML instead |
| Script | A `.js` file and a line to paste | Whole page: paste it anywhere. One section: inside the element that it fills |
| React | One `.tsx` with a component and its types. Nothing to install besides React | See [below](#the-react-component) |
| GLSL only (in HTML) | The shaders, with what each pass reads, where it writes and its values | For an engine of your own. It plays nothing by itself |
| Image | PNG or WebP, 1280 to 3840 pixels on the long side | The moment on screen. Transparent where the background is |
| Video | One loop in MP4 or WebM, 1280 to 3840 pixels, or in GIF, 320 to 800 and 10 to 25 frames per second | Which video codecs there are depends on the browser |
| Project | `<name>.background.json` | To go on there, or [to turn it into code](../AGENTS.md#from-a-saved-project) |

- **Whole page** is `position: fixed` behind everything; **One section** is `position: absolute` and moves with its parent. Both have `z-index: -1`, so the parent of a section needs `isolation: isolate`: the HTML and the script already set it. Behind a whole page, an element with an opaque background of its own covers it.
- **A photo** goes inside the code or next to it. **A video** always goes next to it. In React both kinds of file go in the folder that the site serves at its root, usually `public/`.
- With files next to it, a page opened with a double click only shows a still picture: a browser does not let it read them. Serve it.

## How it behaves

- It stops when it is out of sight, more than 64 pixels away, and when the tab is hidden.
- If the person asks for less motion, it shows one still moment, `plan.still`, and hides the pause button.
- It draws at most 2,304,000 pixels, however large the screen is.
- If the device cannot keep up, it draws fewer pixels and in the end 30 pictures per second.
- The canvas lets clicks through and is hidden from screen readers.
- It follows the pointer and the scroll of the page. Most pieces answer to the pointer only if their `Pointer` control is above 0.
- It recovers by itself if the browser takes the graphics context away.

Each player has a WebGL context of its own, and browsers allow only a few in a page. For many small backgrounds at once, use images or videos.

## `mount(element, plan, options)`

It puts a canvas as the first child of `element`, which must be positioned, and returns a player. It throws without WebGL2 or 16-bit images to draw on; whatever the element had behind stays in sight.

| Option | Without it | |
|---|---|---|
| `paused` | `false` | Starts stopped |
| `maxFps` | that of the screen | 30 is enough for what moves slowly |
| `maxPixels` | `2304000` | The most that the canvas has |
| `adapt` | `true` | Draws less if the device cannot keep up |
| `pauseButton` | none | The element that gets a pause button in its corner. With `document.body`, that of the window |
| `steps` | none | An element whose CSS animations have the same duration. The picture follows their clock, including jumps, pauses and restarts. Without an animation it plays on its own. To enable this in an export, [build the player with steps](../README.md#in-a-program-of-your-own). |

| Player | |
|---|---|
| `ready` | Resolves when the first plan is ready to draw. If you replace it during loading, it waits for the replacement. Shader and file errors reject it |
| `play()`, `pause()` | |
| `update(plan)` | Another plan, without a blank: the old one stays until the new one is ready. Returns a promise |
| `inputs.value` | A number of yours, for a piece of your own that reads `uValue`. Of the ones here only Sky Clock reads it, when it follows the clock, and then the player itself writes the hour in it |
| `inputs.pointer`, `inputs.scroll` | They follow the page while it plays. Paused, you can set them, and then call `draw` |
| `time` | Seconds played |
| `seek(time)`, `draw(time)` | Draw that moment now. `draw` goes forward from the last picture; `seek` does not need it |
| `seekExact(time)`, `drawExact(time)` | The same for a scene with a video, waiting for its exact frame. Pause it first. Disposing the player while it waits rejects the request with `AbortError` |
| `canvas` | |
| `dispose()` | Takes everything away and frees the graphics card, once it has finished with what it was preparing. Call it when the element goes |

## Get to the player of an exported file

- **HTML:** `player` and `plan` are constants of the page, there for any script after them.
- **Script:** `document.querySelector('script[src*="plasma.js"]').player`, with the name of your file, once it has run.
- **React:** through its props.

### The React component

```tsx
<section style={{ position: "relative", isolation: "isolate", minHeight: "100vh" }}>
  <Sky maxFps={30} />
  <h1>Hello</h1>
</section>
```

Its props are `className`, `style`, `paused`, `maxFps` and `value`, all optional. `value` is `inputs.value`, above. The file begins with `"use client"`, for frameworks that render on the server, and with `@ts-nocheck`, because the player inside is minified: the types of the props still count where you use it.

## Change an exported file

`plan` has everything that can be changed by hand:

```js
const plan = {
  ...{ "loop": 24, "still": 17, "settle": 0 },
  passes: [
    { "shader": 0, "values": { "a_core": [0.72, 0.02], "a_reach": 1.2, "b_amount": 0.6, "b_mix": 0.8 }, "reads": {} }
  ],
  shaders: ["…"]
};
```

- `loop` is the seconds that a turn takes: more is slower. `still` is the second shown when nothing may move. Leave `settle` alone.
- In a pass, `a_`, `b_`… are the pieces that were joined in that shader, in order, and `p_` a piece that draws something before. What follows is the name of the control.
- Values are as the shader takes them, not as the controls show them: a percentage is a fraction (`1.2` is 120 %), an angle is in radians, a place goes from 0 to 1 from the lower left corner, and a color is linear light, not hex.
- A palette, `…Stops`, has four numbers for each stop, three of its OKLab color and its position. It is easier to export it again.
- A control may be in several passes: change it in all of them.
- A `choice` is not there. Only the code of the chosen option was exported, so it has to be exported again.

To change it while it plays, in the HTML:

```js
const [pass, ...others] = plan.passes;
player.update({
  ...plan,
  loop: 30,
  passes: [{ ...pass, values: { ...pass.values, a_reach: 0.5 } }, ...others],
});
```

With many changes, or colors, [the package](../package/README.md) is the better way: it takes the values of the controls.
