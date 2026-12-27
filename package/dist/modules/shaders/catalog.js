import piece0 from "./backgrounds/aurora.js";
import piece1 from "./backgrounds/caustics.js";
import piece2 from "./backgrounds/circuit-board.js";
import piece3 from "./backgrounds/clouds.js";
import piece4 from "./backgrounds/color-bands.js";
import piece5 from "./backgrounds/digital-rain.js";
import piece6 from "./backgrounds/dot-field.js";
import piece7 from "./backgrounds/flow-stripes.js";
import piece8 from "./backgrounds/folded-ribbon.js";
import piece9 from "./backgrounds/frost-pane.js";
import piece10 from "./backgrounds/god-rays.js";
import piece11 from "./backgrounds/guilloche.js";
import piece12 from "./backgrounds/hex-grid.js";
import piece13 from "./backgrounds/horizon.js";
import piece14 from "./backgrounds/ink.js";
import piece15 from "./backgrounds/lines.js";
import piece16 from "./backgrounds/liquid-metal.js";
import piece17 from "./backgrounds/louvres.js";
import piece18 from "./backgrounds/marble.js";
import piece19 from "./backgrounds/mesh-gradient.js";
import piece20 from "./backgrounds/mist-ridges.js";
import piece21 from "./backgrounds/nebula.js";
import piece22 from "./backgrounds/night-lights.js";
import piece23 from "./backgrounds/ocean.js";
import piece24 from "./backgrounds/plasma.js";
import piece25 from "./backgrounds/point-terrain.js";
import piece26 from "./backgrounds/rain-on-glass.js";
import piece27 from "./backgrounds/reaction-diffusion.js";
import piece28 from "./backgrounds/silk.js";
import piece29 from "./backgrounds/sky-clock.js";
import piece30 from "./backgrounds/smoke.js";
import piece31 from "./backgrounds/soap-film.js";
import piece32 from "./backgrounds/still-water.js";
import piece33 from "./backgrounds/synthwave.js";
import piece34 from "./backgrounds/topography.js";
import piece35 from "./backgrounds/tunnel.js";
import piece36 from "./backgrounds/voronoi.js";
import piece37 from "./backgrounds/window-light.js";
import piece38 from "./backgrounds/your-image.js";
import piece39 from "./effects/ascii.js";
import piece40 from "./effects/bloom.js";
import piece41 from "./effects/blur.js";
import piece42 from "./effects/color-grade.js";
import piece43 from "./effects/crt.js";
import piece44 from "./effects/cursor-ripple.js";
import piece45 from "./effects/dither.js";
import piece46 from "./effects/fluted-glass.js";
import piece47 from "./effects/glitch.js";
import piece48 from "./effects/gradient-map.js";
import piece49 from "./effects/grain.js";
import piece50 from "./effects/halftone.js";
import piece51 from "./effects/kaleidoscope.js";
import piece52 from "./effects/lens.js";
import piece53 from "./effects/light-rays.js";
import piece54 from "./effects/liquid-warp.js";
import piece55 from "./effects/luma-lines.js";
import piece56 from "./effects/painterly.js";
import piece57 from "./effects/pixelate.js";
import piece58 from "./effects/text-veil.js";
import piece59 from "./effects/trails.js";
import piece60 from "./effects/vignette.js";
/**
 * By the name of the file, as `shaders/README.md` says. A new file is a new piece, without any list. Ids come from links and
 * files too, so the table has nothing but its pieces: not even what every object has, such as `constructor`.
 */
const byId = (files) => Object.assign(Object.create(null), Object.fromEntries(Object.entries(files).map(([path, piece]) => [path.slice(path.lastIndexOf("/") + 1, -3), piece])));
export const catalog = {
    backgrounds: byId({ "aurora.ts": piece0, "caustics.ts": piece1, "circuit-board.ts": piece2, "clouds.ts": piece3, "color-bands.ts": piece4, "digital-rain.ts": piece5, "dot-field.ts": piece6, "flow-stripes.ts": piece7, "folded-ribbon.ts": piece8, "frost-pane.ts": piece9, "god-rays.ts": piece10, "guilloche.ts": piece11, "hex-grid.ts": piece12, "horizon.ts": piece13, "ink.ts": piece14, "lines.ts": piece15, "liquid-metal.ts": piece16, "louvres.ts": piece17, "marble.ts": piece18, "mesh-gradient.ts": piece19, "mist-ridges.ts": piece20, "nebula.ts": piece21, "night-lights.ts": piece22, "ocean.ts": piece23, "plasma.ts": piece24, "point-terrain.ts": piece25, "rain-on-glass.ts": piece26, "reaction-diffusion.ts": piece27, "silk.ts": piece28, "sky-clock.ts": piece29, "smoke.ts": piece30, "soap-film.ts": piece31, "still-water.ts": piece32, "synthwave.ts": piece33, "topography.ts": piece34, "tunnel.ts": piece35, "voronoi.ts": piece36, "window-light.ts": piece37, "your-image.ts": piece38 }),
    effects: byId({ "ascii.ts": piece39, "bloom.ts": piece40, "blur.ts": piece41, "color-grade.ts": piece42, "crt.ts": piece43, "cursor-ripple.ts": piece44, "dither.ts": piece45, "fluted-glass.ts": piece46, "glitch.ts": piece47, "gradient-map.ts": piece48, "grain.ts": piece49, "halftone.ts": piece50, "kaleidoscope.ts": piece51, "lens.ts": piece52, "light-rays.ts": piece53, "liquid-warp.ts": piece54, "luma-lines.ts": piece55, "painterly.ts": piece56, "pixelate.ts": piece57, "text-veil.ts": piece58, "trails.ts": piece59, "vignette.ts": piece60 }),
};
