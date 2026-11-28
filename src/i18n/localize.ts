import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { defaultLanguage, isLanguage, type LocalizedText } from "./languages";

export const localize = (text: LocalizedText, language: string) =>
  text[isLanguage(language) ? language : defaultLanguage];

export function useLocalize() {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return useCallback((text: LocalizedText) => localize(text, language), [language]);
}
