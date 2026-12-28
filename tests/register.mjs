import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(here, "../src");

register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { existsSync } from "node:fs";
      import { join } from "node:path";
      import { pathToFileURL } from "node:url";
      const srcRoot = ${JSON.stringify(srcRoot)};
      function resolveFile(base) {
        for (const ext of ["", ".ts", ".tsx", ".js", "/index.ts"]) {
          const candidate = base + ext;
          if (existsSync(candidate)) return candidate;
        }
        return base + ".ts";
      }
      export async function resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
          const file = resolveFile(join(srcRoot, specifier.slice(2)));
          return { url: pathToFileURL(file).href, shortCircuit: true };
        }
        if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
          const parent = new URL(".", context.parentURL);
          const resolved = new URL(specifier, parent);
          const file = resolveFile(resolved.pathname);
          return { url: pathToFileURL(file).href, shortCircuit: true };
        }
        return nextResolve(specifier, context);
      }
    `),
  pathToFileURL("./"),
);
