import { formatNumber } from "@/i18n/format";
import { languages, type Language } from "@/i18n/languages";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import { lightTheme } from "@/theme/theme";

// The supporter's number card ("#1.248", the brand's Unbounded 900) drawn on a canvas in the
// visitor's browser, over the pre-rendered background `/share/number-bg.png` (see
// scripts/share/cards.tsx): EAS Hosting cannot run satori or resvg at request time. This module
// is imported by a screen that renders on the server, so nothing here touches `document` or
// `Image` outside the functions that draw.

export const NUMBER_CARD_SIZE = 1080;
export const BACKGROUND = "/share/number-bg.png";

// The number's room: the card's width less its frame and padding on both sides, and a margin.
const NUMBER_WIDTH = 760;
const NUMBER_MAX_SIZE = 240;
// The number sits a little above the middle, the caption under it.
const NUMBER_Y = 500;
const CAPTION_SIZE = 44;
const CAPTION_GAP = 56;
// Safari and Firefox have started the save by the time `click()` returns only for small files;
// a late revoke is harmless for a 100 kB image and an early one can cancel the save.
const REVOKE_AFTER_MS = 30_000;

const captions = { mk: mk.join.welcome.cardCaption, en: en.join.welcome.cardCaption };

// "#1.248", with the language's group separator (never Intl: see formatNumber).
export const numberCardLabel = (number: number, language: Language) =>
  `#${formatNumber(number, languages[language].separators)}`;

export const numberCardFileName = (number: number) => `penzija-2060-${number}.png`;

// The largest font size, up to `max`, at which text that measured `measured` px at `at` px of type
// still fits in `width`, in whole pixels (so the text is never wider than the room).
export function fitFontSize({
  max,
  measured,
  at,
  width,
}: {
  max: number;
  measured: number;
  at: number;
  width: number;
}) {
  return Math.min(max, Math.floor((width / measured) * at));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

/**
 * Draws the card on `canvas` (resized to 1080×1080): the background, the number centred over it
 * in Unbounded 900 in the brand teal, sized to fit, and a caption in the language under it. The
 * two fonts are loaded first (`font-display: optional` leaves a face unused when it is late, and a
 * canvas cannot wait for one). Browser only.
 */
export async function drawNumberCard(
  canvas: HTMLCanvasElement,
  number: number,
  language: Language,
) {
  const label = numberCardLabel(number, language);
  const caption = captions[language];
  const { colors, fonts, tones } = lightTheme;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("A canvas is not available");

  const [background] = await Promise.all([
    loadImage(BACKGROUND),
    document.fonts.load(`900 ${NUMBER_MAX_SIZE}px Unbounded`, label),
    document.fonts.load(`700 ${CAPTION_SIZE}px Onest`, caption),
  ]);

  canvas.width = NUMBER_CARD_SIZE;
  canvas.height = NUMBER_CARD_SIZE;
  context.drawImage(background, 0, 0, NUMBER_CARD_SIZE, NUMBER_CARD_SIZE);
  context.textAlign = "center";
  context.textBaseline = "middle";

  context.font = `900 ${NUMBER_MAX_SIZE}px ${fonts.display}`;
  const size = fitFontSize({
    max: NUMBER_MAX_SIZE,
    measured: context.measureText(label).width,
    at: NUMBER_MAX_SIZE,
    width: NUMBER_WIDTH,
  });
  context.font = `900 ${size}px ${fonts.display}`;
  context.fillStyle = tones.good.ink;
  context.fillText(label, NUMBER_CARD_SIZE / 2, NUMBER_Y);

  context.font = `700 ${CAPTION_SIZE}px ${fonts.body}`;
  context.fillStyle = colors.body;
  context.fillText(caption, NUMBER_CARD_SIZE / 2, NUMBER_Y + size / 2 + CAPTION_GAP);
}

/**
 * Draws the card on a detached canvas and saves it as `penzija-2060-<number>.png` through an
 * object URL, which is revoked a little after the click has started the download. Browser only.
 */
export async function downloadNumberCard(number: number, language: Language) {
  const canvas = document.createElement("canvas");
  await drawNumberCard(canvas, number, language);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("No image"))),
      "image/png",
    );
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = numberCardFileName(number);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
}
