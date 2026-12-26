/**
 * What a control for a file shows until it has one: hills before the sun comes up. Drawn once, as
 * wide as a photo, so that it is framed like one.
 */
export const SAMPLE_SIZE = [3, 2] as const;

export const SAMPLE = `void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  float far = length((p - vec2(.68, .44)) * vec2(1.5, 1.));
  vec3 light = mix(vec3(.42, .17, .09), vec3(.045, .075, .17), smoothstep(.2, 1., p.y));
  light += vec3(.75, .33, .1) * exp(-5. * far) + vec3(1., .8, .5) * smoothstep(.062, .055, far);
  for (int i = 0; i < 4; i++) {
    float n = float(i), x = p.x * (2.4 + 1.3 * n) + 2.7 * n;
    float top = .43 - .1 * n + .05 * sin(x) + .025 * sin(2.3 * x + 1.) + .008 * sin(7.1 * x);
    light = mix(light, mix(vec3(.11, .055, .07), vec3(.006, .01, .02), n / 3.), smoothstep(.004, -.004, p.y - top));
  }
  result = vec4(light, 1.);
}`;
