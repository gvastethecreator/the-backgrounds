import type { Background, Effect } from "../engine/contract.ts";
import type { Catalog } from "../project/catalog.ts";

/**
 * By the name of the file, as `shaders/README.md` says. A new file is a new piece, without any list. Ids come from links and
 * files too, so the table has nothing but its pieces: not even what every object has, such as `constructor`.
 */
const byId = <T>(files: Record<string, T>): Record<string, T> =>
  Object.assign(
    Object.create(null),
    Object.fromEntries(
      Object.entries(files).map(([path, piece]) => [path.slice(path.lastIndexOf("/") + 1, -3), piece]),
    ),
  );

export const catalog: Catalog = {
  backgrounds: byId(
    import.meta.glob<Background>("./backgrounds/*.ts", { eager: true, import: "default" }),
  ),
  effects: byId(
    import.meta.glob<Effect>("./effects/*.ts", { eager: true, import: "default" }),
  ),
};
