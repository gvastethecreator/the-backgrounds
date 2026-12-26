# Third-party notices

This package has no code of others. Its shaders use what these people found out. The files named here are those of
<https://github.com/gvastethecreator/the-backgrounds>.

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
