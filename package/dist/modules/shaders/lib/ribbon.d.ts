/**
 * A ribbon in space seen from the front: a band of cloth or paper that folds, twists and passes over
 * itself. Every point knows the times that it passes there, so each one has its face, its back and its light,
 * with clean edges and no steps. `shadowOf` adds the shadow that it casts, on itself and on a wall.
 *
 * Each point asks which parts of the cloth pass in front of it. The ribbon goes anywhere, since it is a line that
 * carries a straight stick across.
 *
 * Whoever uses it writes `cloth`, the body of `void $cloth(float s, out vec3 middle, out vec3 across)`:
 * where the middle of the ribbon is at `s`, from -1 to 1, with z towards the eye, and the stick, from the
 * middle to the edge. `nodes` is how many places of it are looked at: a fold needs some ten.
 */
export declare const ribbon: (cloth: string, nodes?: number) => string;
/**
 * The passes that a piece needs for the shadow of its ribbon, to read `near` and `wide`. A small picture of
 * what the light sees keeps the mean height there and that of its square, blurred little and much. From
 * them comes how much light gets to any height (variance shadow maps, William Donnelly and Andrew Lauritzen,
 * 2006): it is soft, it melts away from what casts it, and it costs two reads.
 *
 * `slant` is GLSL. The wall is at height 0, and all of the ribbon has to be over it.
 */
export declare const shadowOf: (cloth: string, slant: string) => {
    passes: {
        name: string;
        size: number;
        glsl: string;
        reads?: Record<string, string>;
    }[];
    glsl: string;
};
