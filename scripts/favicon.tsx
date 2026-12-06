// The site's icon, drawn once and committed (`pnpm favicon`): the brand number's "2060" in
// Unbounded 900, white on the brand teal (`tones.good.mark`, the colour the number has on the
// site), on two lines so the digits stay legible at 16 px. satori lays the text out as paths, so
// the SVG needs no font at all; resvg renders the PNGs that Safari, bookmarks and home screens
// want. Files are written only when their bytes change, so a second run changes nothing.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

import { tones } from "@/theme/theme";

import { loadFonts } from "./share/cards";

const out = join(import.meta.dirname, "../public");
const SIZE = 512;

const icon = (
  <div
    style={{
      width: SIZE,
      height: SIZE,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: tones.good.mark,
      borderRadius: SIZE * 0.22,
      color: "#FFFFFF",
      fontFamily: "Unbounded",
      fontWeight: 900,
      fontSize: SIZE * 0.4,
      lineHeight: 0.92,
      letterSpacing: -SIZE * 0.012,
    }}
  >
    <div style={{ display: "flex" }}>20</div>
    <div style={{ display: "flex" }}>60</div>
  </div>
);

const sha = (bytes: Uint8Array | string) => createHash("sha256").update(bytes).digest("hex");

async function existing(path: string): Promise<Uint8Array | undefined> {
  try {
    return await readFile(path);
  } catch {
    return undefined;
  }
}

async function write(file: string, bytes: Uint8Array | string): Promise<boolean> {
  const path = join(out, file);
  const before = await existing(path);
  if (before && sha(before) === sha(bytes)) return false;
  await writeFile(path, bytes);
  console.log(`${file}  ${Math.round(bytes.length / 1024)} KB`);
  return true;
}

async function main() {
  const svg = await satori(icon, { width: SIZE, height: SIZE, fonts: loadFonts() });
  const png = (size: number) =>
    new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
  let written = 0;
  for (const [file, bytes] of [
    ["favicon.svg", svg],
    ["favicon-32.png", png(32)],
    ["favicon-192.png", png(192)],
    ["apple-touch-icon.png", png(180)],
    // Browsers and bookmark managers still ask for this path; a PNG under the .ico name works.
    ["favicon.ico", png(32)],
  ] as const) {
    if (await write(file, bytes)) written += 1;
  }
  console.log(`5 icon files, ${written} written`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
