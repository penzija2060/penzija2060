import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

// Reads the route files as text. Importing them would run the loaders and the screens, and would
// resolve a re-exported loader exactly as `pnpm web` does, which is the one thing production does
// not: Expo registers a loader only for `export const loader = ...` written in the route file.
const APP = join(__dirname, "../../app");
const LOADER = /^export const loader = (\w+);$/m;
const REEXPORT = /^export \{([^}]*)\} from "([^"]+)";$/m;

const read = (file: string) => readFileSync(join(APP, file), "utf8");

// Every public Macedonian page: not the layout, the `+` files, the private review page, the API
// or the English tree itself.
const pages = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .filter((file) => !/^(en|api|pregled|__tests__)\//.test(file))
  .filter((file) => !/(^|\/)(_layout|\+[^/]*)\.tsx$/.test(file))
  .sort();

// The names a twin has to pass on, when the page exports them: the screen and its metadata.
const PASSED_ON = {
  default: /^export default\b/m,
  generateMetadata: /^export (const|function) generateMetadata\b/m,
};
const exported = (source: string) =>
  Object.entries(PASSED_ON)
    .filter(([, pattern]) => pattern.test(source))
    .map(([name]) => name);

describe("the English route tree", () => {
  it("finds the pages, nested ones too", () => {
    expect(pages).toEqual(expect.arrayContaining(["index.tsx", "recept/[n].tsx", "patot.tsx"]));
  });

  it("has no /en/pregled: the review page is private and Macedonian only", () => {
    expect(existsSync(join(APP, "en/pregled"))).toBe(false);
  });

  describe.each(pages)("/en twin of %s", (page) => {
    const twin = `en/${page}`;

    it("exists, or the English URL answers 404", () => {
      expect(existsSync(join(APP, twin))).toBe(true);
    });

    it("starts both files with the bootstrap import, or `expo export` fails on StyleSheet.create", () => {
      expect(read(page)).toMatch(/^import "@\/bootstrap";/);
      expect(read(twin)).toMatch(/^import "@\/bootstrap";/);
    });

    it("declares the loader itself, or production ships the page with no data in its HTML", () => {
      // The same line, same identifier; a page with no loader gets none (the next test counts).
      // Expo also accepts `export function loader`, but that would leave the twin unchecked here.
      const source = read(page);
      if (/^export (async )?(const|function) loader\b/m.test(source))
        expect(source).toMatch(LOADER);
      const line = LOADER.exec(source)?.[0];
      const twinSource = read(twin);
      if (line !== undefined) expect(twinSource).toContain(`\n${line}\n`);
      expect(twinSource).not.toMatch(/export\s*\{[^}]*\bloader\b/);
    });

    it("re-exports exactly its default and generateMetadata, and exports nothing else", () => {
      const twinSource = read(twin);
      const [, names = "", from] = REEXPORT.exec(twinSource) ?? [];
      const source = join(APP, page).replace(/\.tsx$/, "");
      expect(
        names
          .split(",")
          .map((name) => name.trim())
          .sort(),
      ).toEqual(exported(read(page)).sort());
      expect(from).toBe(relative(dirname(join(APP, twin)), source));
      // The loader line and the re-export are the only two exports.
      expect(twinSource.match(/^export\b/gm)).toHaveLength(LOADER.test(read(page)) ? 2 : 1);
    });
  });
});
