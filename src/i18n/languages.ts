export const languages = {
  mk: { label: "МК", separators: { group: ".", decimal: "," } },
  en: { label: "EN", separators: { group: ",", decimal: "." } },
} as const;

export type Language = keyof typeof languages;

// Macedonian first: it is the root of the site, English lives under /en.
export const defaultLanguage: Language = "mk";

export const languageCodes = Object.keys(languages) as Language[];

export const isLanguage = (value: string | null | undefined): value is Language =>
  value != null && value in languages;

export type LocalizedText = Record<Language, string>;
