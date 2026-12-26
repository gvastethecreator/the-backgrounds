/** The files that `shadcn add` takes: https://ui.shadcn.com/docs/registry/registry-item-json */
import type { Source } from "./generate.ts";

const SCHEMA = "https://ui.shadcn.com/schema";
const HOME = "https://backgrounds.gvaste.dev";

/** By its name in the folder that is served: the index, and one item for each background. */
export function registryOf(sources: readonly Source[], version: string): Record<string, object> {
  const items = sources.map((source) => {
    const { id, name, definition: { label, about } } = source;
    const path = `components/${id}-background.tsx`;
    const type = "registry:component";
    return {
      name: id,
      type,
      title: label,
      description: about,
      author: "gvaste (https://github.com/gvastethecreator)",
      categories: ["background"],
      dependencies: [`the-backgrounds@^${version}`],
      docs: `Put <${name}Background /> inside an element with the classes "relative isolate", and your content after it.`,
      files: [{ path, type, content: fileOf(source) }],
    };
  });
  const listed = items.map(({ files, ...item }) => ({
    ...item,
    files: files.map(({ path, type }) => ({ path, type })),
  }));
  return {
    registry: { $schema: `${SCHEMA}/registry.json`, name: "the-backgrounds", homepage: HOME, items: listed },
    ...Object.fromEntries(items.map((item) => [item.name, { $schema: `${SCHEMA}/registry-item.json`, ...item }])),
  };
}

/** What stays in the project of the person: the place for the values of theirs. */
function fileOf({ id, name, definition: { about, variants } }: Source): string {
  const [first, ...others] = Object.keys(variants);
  return `import { ${name}, type ${name}Props } from "the-backgrounds/react/${id}";

/**
 * ${about}
 *
 * It fills its parent, which needs \`relative isolate\`. Your editor lists its controls: they go here, or where it is used.
 * Built with the-backgrounds by GVASTE (https://github.com/gvastethecreator/the-backgrounds)
 */
export function ${name}Background(props: ${name}Props) {
  return (
    <${name}
      variant="${first}"${others.length ? ` // or ${others.map((other) => `"${other}"`).join(", ")}` : ""}
      pauseButton
      {...props}
    />
  );
}
`;
}
