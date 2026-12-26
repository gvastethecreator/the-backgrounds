import {
  choice, defineBackground, main, media, palette, percent, point,
} from "../../engine/contract.ts";

/**
 * A pane with one drop, over a drawing of its own or a photo: how a background that already has scenes
 * takes one of the person. The example that `shaders/README.md` points to. It is not for the catalog.
 */
export default defineBackground({
  label: "Pane",
  about: "A drop on a pane, over a photo or a drawn light.",
  family: "Test",
  version: 1,
  loop: 6,
  still: 1,
  controls: {
    scene: main(choice("Scene", { lamp: "Lamp", image: "Image" }, "lamp")),
    photo: media("Image or video"),
    focus: point("Focus", 50, 50),
    blur: main(percent("Blur", 8, 30, 1)),
    colors: palette("Colors", [[0, "#0b0b0f"], [1, "#ffa04a"]]),
  },
  variants: {
    lamp: { label: "Lamp", tone: "dark", values: {} },
    image: { label: "Image", tone: "dark", values: { scene: "image", focus: [60, 40] } },
  },
  // Small, because it is out of focus. It is drawn once with a photo, and all the time with a video.
  passes: [
    {
      name: "behind",
      size: 270,
      once: true,
      glsl: ({ scene }) => `vec4 $main(vec2 uv) {
        ${
          scene === "image"
            ? "vec4 seen = haze($photo, cover(uv, $photoSize(), $focus), $blur); return vec4(seen.rgb, 1.);"
            : "return vec4($colors(exp(-length(centered(uv) - centered($focus)) / (.1 + $blur))), 1.);"
        }
      }`,
    },
  ],
  reads: { behind: "behind" },
  glsl: ({ scene }) => `vec4 $background(vec2 uv) {
    vec3 light = texture($behind, uv).rgb;
    vec2 p = centered(uv) - vec2(.25 * cos(6.2831853 * uPhase), .1);
    // The drop turns what is behind upside down.
    vec2 through = .5 - p / .16 * .4;
    vec3 drop = ${scene === "image" ? "texture($photo, cover(through, $photoSize(), $focus)).rgb" : "texture($behind, through).rgb"};
    return vec4(mix(light, drop, ramp(length(p), .16, .15)), 1.);
  }`,
});
