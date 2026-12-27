# Third-party notices

the-backgrounds uses the work of others, listed here with the terms they ask for. Its own license does not change them.

## Ideas and formulas of others

- The filter of 13 samples that makes the image smaller in Bloom, by Jorge Jimenez, "Next Generation Post Processing in Call of Duty:
  Advanced Warfare", SIGGRAPH 2014. It is the technique of that talk, not its code. It travels in every export with Bloom.

- OKLab, the color space in which the palettes are mixed, by Björn Ottosson, <https://bottosson.github.io/posts/oklab/>.

- The color of the sky, in `shaders/lib/sky.ts`: how air and dust scatter the light, by Nishita and others, "Display of The Earth
  Taking into Account Atmospheric Scattering", SIGGRAPH 1993, and the way of the light through the air, by Christian Schüler, "An
  Approximation to the Chapman Grazing-Incidence Function for Atmospheric Scattering", GPU Pro 3, 2012. Written from the formulas.

- The soft shadow of a ribbon, in `shaders/lib/ribbon.ts`: variance shadow maps, by William Donnelly and Andrew Lauritzen, "Variance
  Shadow Maps", I3D 2006. Written from the technique.

- The shine of the far sea, in `shaders/backgrounds/ocean.ts`: the slope of the waves that are smaller than a pixel makes it wider, by
  Eric Bruneton, Fabrice Neyret and Nicolas Holzschuch, "Real-time Realistic Ocean Lighting using Seamless Transitions from Geometry to
  BRDF", Computer Graphics Forum, 2010. Only the idea; the code is our own.

- The blue noise of Dither, made by `shaders/blue-noise/build.ts`: the void and cluster method, by Robert Ulichney, "The
  Void-and-Cluster Method for Dither Array Generation", 1993. Written from the method.

- How much light goes on ahead through dust and mist, in `shaders/lib/scatter.ts`: by Louis Henyey and Jesse Greenstein, "Diffuse
  radiation in the Galaxy", The Astrophysical Journal 93, 1941. Written from the formula.

- The two substances that feed and eat each other, in `shaders/backgrounds/reaction-diffusion.ts`: the model by Peter Gray and Stephen
  Scott, "Autocatalytic reactions in the isothermal, continuous stirred tank reactor", Chemical Engineering Science 39, 1984, as Karl
  Sims explains it, <https://www.karlsims.com/rd.html>. Written from the equations.

- The shapes in Clouds, in `shaders/backgrounds/clouds.ts`, use the distance to nearby points from Steven Worley, "A Cellular
  Texture Basis Function", SIGGRAPH 1996, and the smooth union by Inigo Quilez, <https://iquilezles.org/articles/smin/>.
  The steps through empty space follow John C. Hart, "Sphere Tracing", The Visual Computer 12, 1996. The light that bounces
  through the cloud follows Magnus Wrenninge and others, "Oz: The Great and Volumetric", SIGGRAPH 2013. The curve used to
  enlarge the picture is from Edwin Catmull and Raphael Rom, "A Class of Local Interpolating Splines", 1974.

- The way a crest ends in Flow Stripes, in `shaders/backgrounds/flow-stripes.ts`, follows the idea of phase in Tricard and
  others, "Procedural Phasor Noise", ACM Transactions on Graphics 38 (4), 2019.

- The lines that rise with the brightness of the picture in `shaders/effects/luma-lines.ts` follow the idea of the video
  synthesizer by Steve Rutt and Bill Etra, 1973.

- The order of the brushes in `shaders/effects/painterly.ts`, from large strokes to small details, follows Aaron Hertzmann,
  "Painterly Rendering with Curved Brush Strokes of Multiple Sizes", SIGGRAPH 1998.

## Packages

No background, effect or export carries any of these, nor are they in this repository. They are installed with it, for the entries
that need them. A program that uses those entries carries them, and their terms.

| Package        | Version | License | Needed by                                              | Source code                                 |
| -------------- | ------- | ------- | ------------------------------------------------------ | ------------------------------------------- |
| mediabunny     | 1.66.8  | MPL-2.0 | `the-backgrounds/video`, `the-backgrounds/media/video` | <https://github.com/Vanilagy/mediabunny>    |
| modern-gif     | 2.1.0   | MIT     | `the-backgrounds/video`                                | <https://github.com/qq15725/modern-gif>     |
| modern-palette | 2.0.0   | MIT     | modern-gif                                             | <https://github.com/qq15725/modern-palette> |
| zod            | 4.6.7   | MIT     | `the-backgrounds/project`                              | <https://github.com/colinhacks/zod>         |

## mediabunny: Mozilla Public License 2.0

Copyright (c) 2026-present, Vanilagy and contributors

`the-backgrounds/video` uses Mediabunny to write MP4 and WebM files, and `the-backgrounds/media/video` to read them. Its source code is
under the terms of the Mozilla Public License, v. 2.0, which you can read at <https://mozilla.org/MPL/2.0/>. You can get the source code
of the version used here, unmodified, at <https://github.com/Vanilagy/mediabunny/tree/v1.66.8>, and also inside the package,
<https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz>.

## MIT License

- modern-gif: Copyright (c) 2021-PRESENT wxm
- modern-palette: Copyright (c) 2021-PRESENT wxm
- zod: Copyright (c) 2025 Colin McDonnell

```text
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
