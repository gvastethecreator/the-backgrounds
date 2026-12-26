import type { Plan } from "../player/plan.ts";

/** What the code of this plan owes to others, for a comment in the file. The longer version is in `THIRD_PARTY_NOTICES.md`. */
export const creditsOf = ({ shaders }: Plan): string =>
  // The name of the function in `shaders/lib/pyramid.ts`. The compiler keeps it.
  shaders.some((shader) => shader.includes("vec4 shrink("))
    ? 'The 13-sample blur is the technique of Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014.'
    : "";
