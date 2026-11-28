import type { LocalizedText } from "@/i18n/languages";

// The mistakes-and-changes log on /za-nas#greska, newest first. Every factual correction gets a
// dated entry; changing a calculator assumption does too (spec section 8).
export type ChangelogEntry = { date: string; text: LocalizedText };

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "2026-11-28",
    text: {
      mk: "Чекор 1 преформулиран: „но не и ветувањата“ наместо „кога е добро“. Намалувањето на придонесите од 2009–10 беше во криза, не во добри години.",
      en: "Step 1 reworded: ‘but not the promises’ instead of ‘when times are good’. The 2009–10 contribution cut happened during the crisis, not in good years.",
    },
  },
  {
    date: "2026-11-27",
    text: {
      mk: "Вториот столб е околу 20% од БДП (17,16% на крајот на 2024 според МАПАС, околу 20% денес), не 13,5% како во првата верзија на нацртот.",
      en: "The second pillar is about 20% of GDP (17.16% at the end of 2024 per MAPAS, about 20% today), not 13.5% as in the first version of the blueprint.",
    },
  },
  {
    date: "2026-11-27",
    text: {
      mk: "Стапката 19,9% важи само јули–декември 2026 и е прераспределба од осигурувањето за невработеност, не зголемување на вкупните придонеси.",
      en: "The 19.9% rate applies only from July to December 2026 and is a reallocation from unemployment insurance, not an increase in total contributions.",
    },
  },
];
