import { useTranslation } from "react-i18next";

import { en } from "./en";
import { defaultLanguage, isLanguage, languages, type Language } from "./languages";
import { mk } from "./mk";

type Separators = { group: string; decimal: string };

// Glues a number to its unit (or a split-apart count back to its words) so a line never breaks
// between them.
export const NBSP = "\u00A0";

// Not Intl: Chrome ships no `mk` number data and silently falls back to en-US.
export function formatNumber(value: number, { group, decimal }: Separators, fractionDigits = 0) {
  const [integer, fraction] = value.toFixed(fractionDigits).split(".");
  const sign = integer.startsWith("-") ? "-" : "";
  const grouped = integer.replace("-", "").replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return fraction ? `${sign}${grouped}${decimal}${fraction}` : `${sign}${grouped}`;
}

// The same, by language: for code that has a language and no hook (a server render, a script).
export const formatNumberIn = (value: number, language: Language, fractionDigits = 0) =>
  formatNumber(value, languages[language].separators, fractionDigits);

// ISO date (yyyy-mm-dd) → "22.11.2026" in Macedonian (the format of Macedonian documents) and
// "22 November 2026" in English: a numeric "06.12.2026" reads as June 12 to an American, and the
// written month is unambiguous for every English reader (launch checklist, C12).
export const formatDate = (iso: string, language: Language = "mk") => {
  const [year, month, day] = iso.slice(0, 10).split("-");
  if (language === "en") {
    const name = en.common.months[Number(month) - 1];
    return `${Number(day)} ${name} ${year}`;
  }
  return `${day}.${month}.${year}`;
};

const unitWords = { mk: mk.common.years, en: en.common.years };

// Macedonian takes the singular after 1, 21, 31 … but not 11 (CLDR); English only after 1. Not
// Intl.PluralRules, for the same reason as the numbers above.
const isOne = (value: number, language: Language) =>
  language === "mk" ? value % 10 === 1 && value % 100 !== 11 : value === 1;

// The unit alone ("година", "години", "years"), for a field that shows the number on its own.
export function yearsWord(value: number, language: Language) {
  const words = unitWords[language];
  return isOne(value, language) ? words.one : words.other;
}

// "1 година", "21 година", "11 години", "2 years": the number and its unit are glued with a
// no-break space so a line never ends between them.
export function years(value: number, language: Language) {
  const number = formatNumber(value, languages[language].separators);
  return `${number} ${yearsWord(value, language)}`;
}

export function useFormat() {
  const { t, i18n } = useTranslation();
  const language = isLanguage(i18n.language) ? i18n.language : defaultLanguage;
  const { separators } = languages[language];

  return {
    number: (value: number, fractionDigits = 0) => formatNumber(value, separators, fractionDigits),
    percent: (share: number, fractionDigits = 0) =>
      `${formatNumber(share * 100, separators, fractionDigits)}%`,
    denars: (value: number) => t("common.denars", { value: formatNumber(value, separators) }),
    date: (iso: string) => formatDate(iso, language),
    years: (value: number) => years(value, language),
    yearsWord: (value: number) => yearsWord(value, language),
  };
}
