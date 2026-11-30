import { existsSync } from "node:fs";
import { join } from "node:path";

import { BACKGROUND } from "@/features/supporters/utils/numberCard";
import { languageCodes } from "@/i18n/languages";
import { shareImage } from "@/lib/metadata";

import { STEPS } from "../data/steps";
import { stepShareImage } from "../utils/share";

// Every card the pages point at is a PNG in `public/share`, pre-rendered by `pnpm share:render` and
// committed (satori and resvg never run at request time). A step added, or a language, without
// its cards would otherwise ship pages whose link previews are broken: this reads only the file
// names, so it needs neither satori nor a browser.
const cards = [
  ...languageCodes.map((language) => shareImage(language)),
  ...languageCodes.flatMap((language) => STEPS.map(({ n }) => stepShareImage(n, language))),
  BACKGROUND,
];

describe("the share cards", () => {
  it("are listed once each: a site card and a card per step, in every language, and the number card's ground", () => {
    expect(cards).toHaveLength(languageCodes.length * (1 + STEPS.length) + 1);
    expect(new Set(cards).size).toBe(cards.length);
  });

  it.each(cards)("exists in public/share: %s", (card) => {
    expect(card.startsWith("/share/")).toBe(true);
    expect(existsSync(join(process.cwd(), "public", card))).toBe(true);
  });
});
