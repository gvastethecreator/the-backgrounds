import piece0 from "./backgrounds/aurora.js";
import piece1 from "./backgrounds/caustics.js";
import piece2 from "./backgrounds/circuit-board.js";
import piece3 from "./backgrounds/color-bands.js";
import piece4 from "./backgrounds/digital-rain.js";
import piece5 from "./backgrounds/dot-field.js";
import piece6 from "./backgrounds/folded-ribbon.js";
import piece7 from "./backgrounds/frost-pane.js";
import piece8 from "./backgrounds/god-rays.js";
import piece9 from "./backgrounds/guilloche.js";
import piece10 from "./backgrounds/hex-grid.js";
import piece11 from "./backgrounds/horizon.js";
import piece12 from "./backgrounds/lines.js";
import piece13 from "./backgrounds/liquid-metal.js";
import piece14 from "./backgrounds/louvres.js";
import piece15 from "./backgrounds/marble.js";
import piece16 from "./backgrounds/mesh-gradient.js";
import piece17 from "./backgrounds/mist-ridges.js";
import piece18 from "./backgrounds/nebula.js";
import piece19 from "./backgrounds/night-lights.js";
import piece20 from "./backgrounds/ocean.js";
import piece21 from "./backgrounds/plasma.js";
import piece22 from "./backgrounds/point-terrain.js";
import piece23 from "./backgrounds/rain-on-glass.js";
import piece24 from "./backgrounds/reaction-diffusion.js";
import piece25 from "./backgrounds/silk.js";
import piece26 from "./backgrounds/sky-clock.js";
import piece27 from "./backgrounds/smoke.js";
import piece28 from "./backgrounds/soap-film.js";
import piece29 from "./backgrounds/still-water.js";
import piece30 from "./backgrounds/synthwave.js";
import piece31 from "./backgrounds/topography.js";
import piece32 from "./backgrounds/voronoi.js";
import piece33 from "./backgrounds/window-light.js";
import piece34 from "./backgrounds/your-image.js";
import piece35 from "./effects/ascii.js";
import piece36 from "./effects/bloom.js";
import piece37 from "./effects/blur.js";
import piece38 from "./effects/color-grade.js";
import piece39 from "./effects/crt.js";
import piece40 from "./effects/cursor-ripple.js";
import piece41 from "./effects/dither.js";
import piece42 from "./effects/fluted-glass.js";
import piece43 from "./effects/glitch.js";
import piece44 from "./effects/gradient-map.js";
import piece45 from "./effects/grain.js";
import piece46 from "./effects/halftone.js";
import piece47 from "./effects/kaleidoscope.js";
import piece48 from "./effects/lens.js";
import piece49 from "./effects/light-rays.js";
import piece50 from "./effects/liquid-warp.js";
import piece51 from "./effects/pixelate.js";
import piece52 from "./effects/text-veil.js";
import piece53 from "./effects/trails.js";
import piece54 from "./effects/vignette.js";
/**
 * By the name of the file, as `shaders/README.md` says. A new file is a new piece, without any list. Ids come from links and
 * files too, so the table has nothing but its pieces: not even what every object has, such as `constructor`.
 */
const byId = (files) => Object.assign(Object.create(null), Object.fromEntries(Object.entries(files).map(([path, piece]) => [path.slice(path.lastIndexOf("/") + 1, -3), piece])));
export const catalog = {
    backgrounds: byId({ "aurora.ts": piece0, "caustics.ts": piece1, "circuit-board.ts": piece2, "color-bands.ts": piece3, "digital-rain.ts": piece4, "dot-field.ts": piece5, "folded-ribbon.ts": piece6, "frost-pane.ts": piece7, "god-rays.ts": piece8, "guilloche.ts": piece9, "hex-grid.ts": piece10, "horizon.ts": piece11, "lines.ts": piece12, "liquid-metal.ts": piece13, "louvres.ts": piece14, "marble.ts": piece15, "mesh-gradient.ts": piece16, "mist-ridges.ts": piece17, "nebula.ts": piece18, "night-lights.ts": piece19, "ocean.ts": piece20, "plasma.ts": piece21, "point-terrain.ts": piece22, "rain-on-glass.ts": piece23, "reaction-diffusion.ts": piece24, "silk.ts": piece25, "sky-clock.ts": piece26, "smoke.ts": piece27, "soap-film.ts": piece28, "still-water.ts": piece29, "synthwave.ts": piece30, "topography.ts": piece31, "voronoi.ts": piece32, "window-light.ts": piece33, "your-image.ts": piece34 }),
    effects: byId({ "ascii.ts": piece35, "bloom.ts": piece36, "blur.ts": piece37, "color-grade.ts": piece38, "crt.ts": piece39, "cursor-ripple.ts": piece40, "dither.ts": piece41, "fluted-glass.ts": piece42, "glitch.ts": piece43, "gradient-map.ts": piece44, "grain.ts": piece45, "halftone.ts": piece46, "kaleidoscope.ts": piece47, "lens.ts": piece48, "light-rays.ts": piece49, "liquid-warp.ts": piece50, "pixelate.ts": piece51, "text-veil.ts": piece52, "trails.ts": piece53, "vignette.ts": piece54 }),
};
