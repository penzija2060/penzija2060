// Copies the site's fonts from Fontsource into public/fonts and writes public/fonts/fonts.css:
//   pnpm fonts
// Served from our own domain so visitors' browsers never contact Google Fonts. Re-run after
// changing the weights below or upgrading the @fontsource packages; the output is committed.
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const FAMILIES = [
  { pkg: "onest", weights: [400, 500, 600, 700, 800] },
  { pkg: "jetbrains-mono", weights: [500, 700] },
  { pkg: "unbounded", weights: [700, 900] },
];
// Macedonian, plus Latin for English and transliterated names.
const SUBSETS = ["cyrillic", "cyrillic-ext", "latin", "latin-ext"];

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const out = join(root, "public/fonts");

async function main() {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const blocks: string[] = [];
  for (const { pkg, weights } of FAMILIES) {
    const dir = join(root, "node_modules/@fontsource", pkg);
    for (const weight of weights) {
      const css = await readFile(join(dir, `${weight}.css`), "utf8");
      for (const block of css.split(/(?=\/\* )/)) {
        const subset = SUBSETS.find((name) => block.startsWith(`/* ${pkg}-${name}-${weight}-`));
        const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
        if (!subset || !file) continue;
        await copyFile(join(dir, "files", file), join(out, file));
        // woff2 only: every browser that runs the site supports it.
        blocks.push(
          block.replace(/src: [^;]+;/, `src: url(/fonts/${file}) format('woff2');`).trim(),
        );
      }
    }
  }
  await writeFile(join(out, "fonts.css"), `${blocks.join("\n\n")}\n`);
  console.log(`${blocks.length} font files → public/fonts`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
