// Renders the share cards (scripts/share/cards.tsx) to public/share/:
//   pnpm share:render
// satori lays each card out as SVG and resvg turns that into a PNG. A file is written only when
// its bytes differ from what is already on disk, so a second run changes nothing. Prints
// "23 cards, 0 written". Re-run after changing a card, a step's title or summary, the cited
// sources' short names or the domain; the output is committed.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

import { cards, loadFonts } from "./cards";

const out = join(import.meta.dirname, "../../public/share");

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

async function existing(path: string): Promise<Uint8Array | undefined> {
  try {
    return await readFile(path);
  } catch {
    return undefined;
  }
}

async function main() {
  const fonts = loadFonts();
  const all = cards();
  await mkdir(out, { recursive: true });

  let written = 0;
  for (const { file, width, height, element } of all) {
    const svg = await satori(element, { width, height, fonts });
    const png = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
    const path = join(out, file);
    const before = await existing(path);
    if (before && sha(before) === sha(png)) continue;
    await writeFile(path, png);
    written += 1;
    console.log(`${file}  ${Math.round(png.length / 1024)} KB`);
  }
  console.log(`${all.length} cards, ${written} written`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
