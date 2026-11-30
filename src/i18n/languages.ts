export const languages = {
  mk: { label: "МК", separators: { group: ".", decimal: "," } },
  en: { label: "EN", separators: { group: ",", decimal: "." } },
} as const;

export type Language = keyof typeof languages;

// Macedonian first: it is the root of the site, English lives under /en.
export const defaultLanguage: Language = "mk";

export const languageCodes = Object.keys(languages) as Language[];

// One of the codes in the list, never a name every object inherits ("constructor", "toString",
// "__proto__"), which `in` would accept.
export const isLanguage = (value: string | null | undefined): value is Language =>
  value != null && languageCodes.includes(value as Language);

export type LocalizedText = Record<Language, string>;
