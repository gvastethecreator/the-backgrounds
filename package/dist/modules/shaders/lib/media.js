/** For the files of the person. The `size` they ask for is `$photoSize()`, if the control is called `photo`. */
export const MEDIA = {
    /** From `uv` to the file, so that it fills the picture and never stretches. What is at `focus` stays in sight. */
    cover: `vec2 cover(vec2 uv, vec2 size, vec2 focus) {
    vec2 part = uFrame / size;
    return focus + (uv - focus) * part / max(part.x, part.y);
  }`,
    /** The same, but all of it is in sight: what is not from 0 to 1 is outside of the file. */
    contain: `vec2 contain(vec2 uv, vec2 size, vec2 focus) {
    vec2 part = uFrame / size;
    return focus + (uv - focus) * part / min(part.x, part.y);
  }`,
    /** How much of a pixel is inside of the file: 1, or less on its border. */
    within: `float within(vec2 at) {
    vec2 far = (abs(at - .5) - .5) / max(fwidth(at), 1e-6);
    return clamp(.5 - max(far.x, far.y), 0., 1.);
  }`,
    /** A file out of focus. `wide`: how much each point spreads, as a part of its short side. */
    haze: `vec4 haze(sampler2D file, vec2 uv, float wide) {
    vec2 size = vec2(textureSize(file, 0));
    float level = max(0., log2(wide * min(size.x, size.y)));
    size *= exp2(-level);
    vec2 p = uv * size, at = floor(p), f = p - at - .5;
    // Nine reads that leave as softly as they come, so that no square is seen.
    vec2 weights[3] = vec2[3](.5 * (.5 - f) * (.5 - f), .75 - f * f, .5 * (.5 + f) * (.5 + f));
    vec4 sum = vec4(0.);
    for (int i = 0; i < 9; i++) {
      ivec2 to = ivec2(i % 3, i / 3);
      sum += weights[to.x].x * weights[to.y].y
        * textureLod(file, (at + vec2(to) - .5) / size, level);
    }
    return sum;
  }`,
};
