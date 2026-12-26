export const BEND = {
    /**
     * From the plane to a stem that starts in 0 towards +x and curves: x along it and y across. `bend` is
     * how many radians it turns per unit of length, and is never 0.
     */
    unroll: `vec2 unroll(vec2 p, float bend) {
    vec2 arm = vec2(bend * p.x, 1. - bend * p.y);
    return vec2(atan(arm.x, arm.y), 1. - length(arm)) / bend;
  }`,
};
