/**
 * What a shiny thing sees around it in a photo studio, by formula: two soft boxes, a wall that darkens
 * upwards, a bright horizon and a floor. That is how the eye knows that something is metal, glass or satin, so
 * the shapes are few and plain, and bend with the surface.
 */
export const STUDIO_LIGHT = {
    /** A lit rectangle that hangs at `at`, of length 1, and looks at the middle. `size` is from its center to its sides. */
    softBox: `float softBox(vec3 way, vec3 at, vec2 size, float blur) {
    vec3 side = normalize(vec3(at.z, 0., -at.x));
    float ahead = dot(way, at);
    vec2 q = vec2(dot(way, side), dot(way, cross(at, side))) / max(ahead, .05);
    // One edge less the other: when the blur is larger than the box, it pales instead of growing.
    return (ramp(q.x, -size.x - blur, -size.x + blur) - ramp(q.x, size.x - blur, size.x + blur))
      * (ramp(q.y, -size.y - blur, -size.y + blur) - ramp(q.y, size.y - blur, size.y + blur)) * ramp(ahead, 0., .25);
  }`,
    /**
     * In x the room, 0 to 1; in y the large box, above and to the left, and in z a long thin one, to the right.
     * `way` is where the surface looks at, of length 1, with y up and z towards the eye. `turn` walks the
     * lights around it, and `blur` is how rough it is, from about .01 for a mirror to 1. Pass at least what a
     * pixel spans, or a thin reflection sparkles.
     */
    studioLight: `vec3 studioLight(vec3 way, float turn, float blur) {
    vec3 at = vec3(way.x * cos(turn) - way.z * sin(turn), way.y, way.x * sin(turn) + way.z * cos(turn));
    blur = max(blur, .008);
    float wall = mix(1., .12, ramp(at.y, -.1, .65)) + .3 * ramp(at.y, .7, 1.), below = mix(.02, .7, ramp(at.y, -.1, -.95));
    return vec3(
      mix(below, wall, ramp(at.y, -.1 - blur, -.1 + blur)),
      softBox(at, vec3(-.5735, .5735, .585), vec2(.62, .42), blur) * (.45 + .65 * ramp(at.y, .1, .95)),
      softBox(at, vec3(.92, .12, .373), vec2(.09, .85), blur));
  }`,
};
