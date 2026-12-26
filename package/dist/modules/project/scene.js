import { find } from "./catalog.js";
/**
 * The project as the compiler takes it: without what is hidden or this app does not have. Null if that is the background.
 * `solo`: only that effect, also if it is hidden. `bare`: none. Where a file of the person is not here, the sample shows.
 */
export function sceneOf(project, catalog, addressOf, { solo = null, bare = false } = {}) {
    const { background, effects, effectsMix = 1, loop } = project;
    const alone = effects.some(({ id }) => id === solo);
    const definition = find(catalog.backgrounds, background);
    if (typeof definition === "string")
        return null;
    return {
        background: {
            id: background.id,
            definition,
            values: known(definition, background.values, addressOf),
            seed: background.seed,
            brightness: background.brightness,
        },
        effects: (bare ? [] : effects).flatMap(({ id, effect, values, mix, visible }) => {
            const own = find(catalog.effects, effect);
            if (typeof own === "string" || (alone ? id !== solo : !visible))
                return [];
            return { id, definition: own, values: known(own, values, addressOf), mix: mix * effectsMix };
        }),
        loop: loop.seconds,
    };
}
/** A file keeps what an older version wrote, and the compiler does not take what it does not know. */
const known = ({ controls }, values, addressOf) => Object.fromEntries(Object.entries(values)
    .filter(([name]) => Object.hasOwn(controls, name))
    .map(([name, value]) => [name, controls[name].kind === "media" ? here(value, addressOf) : value]));
function here({ src: id, seconds }, addressOf) {
    const src = id && addressOf(id);
    return src ? { src, ...(seconds && { seconds }) } : { src: "" };
}
/** The files of the person that it needs, and the effect that each one is of, if it is not of the background. */
export function filesOf({ background, effects }) {
    const own = (values) => Object.values(values).filter((value) => typeof value === "object" && "src" in value && value.src !== "");
    return [
        ...own(background.values),
        ...effects.flatMap(({ id, values }) => own(values).map((file) => ({ ...file, effect: id }))),
    ];
}
