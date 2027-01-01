import piece0 from "./backgrounds/aftershift.js";
import piece1 from "./backgrounds/aurora.js";
import piece2 from "./backgrounds/caustics.js";
import piece3 from "./backgrounds/circuit-board.js";
import piece4 from "./backgrounds/clouds.js";
import piece5 from "./backgrounds/color-bands.js";
import piece6 from "./backgrounds/cusp-light.js";
import piece7 from "./backgrounds/dark-field.js";
import piece8 from "./backgrounds/digital-rain.js";
import piece9 from "./backgrounds/discontinuity.js";
import piece10 from "./backgrounds/dot-field.js";
import piece11 from "./backgrounds/flow-stripes.js";
import piece12 from "./backgrounds/folded-ribbon.js";
import piece13 from "./backgrounds/frost-pane.js";
import piece14 from "./backgrounds/god-rays.js";
import piece15 from "./backgrounds/guilloche.js";
import piece16 from "./backgrounds/hex-grid.js";
import piece17 from "./backgrounds/horizon.js";
import piece18 from "./backgrounds/ink.js";
import piece19 from "./backgrounds/isochrome.js";
import piece20 from "./backgrounds/lines.js";
import piece21 from "./backgrounds/liquid-metal.js";
import piece22 from "./backgrounds/louvres.js";
import piece23 from "./backgrounds/marble.js";
import piece24 from "./backgrounds/mesh-gradient.js";
import piece25 from "./backgrounds/mist-ridges.js";
import piece26 from "./backgrounds/nebula.js";
import piece27 from "./backgrounds/night-lights.js";
import piece28 from "./backgrounds/ocean.js";
import piece29 from "./backgrounds/offbeat.js";
import piece30 from "./backgrounds/oscillon.js";
import piece31 from "./backgrounds/plasma.js";
import piece32 from "./backgrounds/point-terrain.js";
import piece33 from "./backgrounds/rain-on-glass.js";
import piece34 from "./backgrounds/reaction-diffusion.js";
import piece35 from "./backgrounds/shear-beam.js";
import piece36 from "./backgrounds/silk.js";
import piece37 from "./backgrounds/sky-clock.js";
import piece38 from "./backgrounds/smoke.js";
import piece39 from "./backgrounds/soap-film.js";
import piece40 from "./backgrounds/still-water.js";
import piece41 from "./backgrounds/swerve.js";
import piece42 from "./backgrounds/synthwave.js";
import piece43 from "./backgrounds/topography.js";
import piece44 from "./backgrounds/tunnel.js";
import piece45 from "./backgrounds/voronoi.js";
import piece46 from "./backgrounds/window-light.js";
import piece47 from "./backgrounds/your-image.js";
import piece48 from "./effects/ascii.js";
import piece49 from "./effects/bloom.js";
import piece50 from "./effects/blur.js";
import piece51 from "./effects/color-grade.js";
import piece52 from "./effects/crt.js";
import piece53 from "./effects/cursor-ripple.js";
import piece54 from "./effects/dither.js";
import piece55 from "./effects/fluted-glass.js";
import piece56 from "./effects/glitch.js";
import piece57 from "./effects/gradient-map.js";
import piece58 from "./effects/grain.js";
import piece59 from "./effects/halftone.js";
import piece60 from "./effects/kaleidoscope.js";
import piece61 from "./effects/lens.js";
import piece62 from "./effects/light-rays.js";
import piece63 from "./effects/liquid-warp.js";
import piece64 from "./effects/luma-lines.js";
import piece65 from "./effects/painterly.js";
import piece66 from "./effects/pixelate.js";
import piece67 from "./effects/text-veil.js";
import piece68 from "./effects/trails.js";
import piece69 from "./effects/vignette.js";
/**
 * By the name of the file, as `shaders/README.md` says. A new file is a new piece, without any list. Ids come from links and
 * files too, so the table has nothing but its pieces: not even what every object has, such as `constructor`.
 */
const byId = (files) => Object.assign(Object.create(null), Object.fromEntries(Object.entries(files).map(([path, piece]) => [path.slice(path.lastIndexOf("/") + 1, -3), piece])));
export const catalog = {
    backgrounds: byId({ "aftershift.ts": piece0, "aurora.ts": piece1, "caustics.ts": piece2, "circuit-board.ts": piece3, "clouds.ts": piece4, "color-bands.ts": piece5, "cusp-light.ts": piece6, "dark-field.ts": piece7, "digital-rain.ts": piece8, "discontinuity.ts": piece9, "dot-field.ts": piece10, "flow-stripes.ts": piece11, "folded-ribbon.ts": piece12, "frost-pane.ts": piece13, "god-rays.ts": piece14, "guilloche.ts": piece15, "hex-grid.ts": piece16, "horizon.ts": piece17, "ink.ts": piece18, "isochrome.ts": piece19, "lines.ts": piece20, "liquid-metal.ts": piece21, "louvres.ts": piece22, "marble.ts": piece23, "mesh-gradient.ts": piece24, "mist-ridges.ts": piece25, "nebula.ts": piece26, "night-lights.ts": piece27, "ocean.ts": piece28, "offbeat.ts": piece29, "oscillon.ts": piece30, "plasma.ts": piece31, "point-terrain.ts": piece32, "rain-on-glass.ts": piece33, "reaction-diffusion.ts": piece34, "shear-beam.ts": piece35, "silk.ts": piece36, "sky-clock.ts": piece37, "smoke.ts": piece38, "soap-film.ts": piece39, "still-water.ts": piece40, "swerve.ts": piece41, "synthwave.ts": piece42, "topography.ts": piece43, "tunnel.ts": piece44, "voronoi.ts": piece45, "window-light.ts": piece46, "your-image.ts": piece47 }),
    effects: byId({ "ascii.ts": piece48, "bloom.ts": piece49, "blur.ts": piece50, "color-grade.ts": piece51, "crt.ts": piece52, "cursor-ripple.ts": piece53, "dither.ts": piece54, "fluted-glass.ts": piece55, "glitch.ts": piece56, "gradient-map.ts": piece57, "grain.ts": piece58, "halftone.ts": piece59, "kaleidoscope.ts": piece60, "lens.ts": piece61, "light-rays.ts": piece62, "liquid-warp.ts": piece63, "luma-lines.ts": piece64, "painterly.ts": piece65, "pixelate.ts": piece66, "text-veil.ts": piece67, "trails.ts": piece68, "vignette.ts": piece69 }),
};
