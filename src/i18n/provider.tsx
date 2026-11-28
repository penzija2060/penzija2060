import { usePathname } from "expo-router";
import { useEffect, useMemo, type ReactNode } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { Platform } from "react-native";

import i18n from "./index";
import { defaultLanguage, isLanguage, type Language } from "./languages";
import { routeLanguage } from "./route";

// The URL is the language. Each language gets its own clone of the shared instance (same
// resources, own language), so the shared instance is never switched: concurrent server renders
// in different languages cannot affect each other.
export default function LanguageProvider({ children }: { children: ReactNode }) {
  const language = routeLanguage(usePathname());
  const instance = useMemo(
    () => i18n.cloneInstance({ lng: language, initAsync: false }),
    [language],
  );

  // The server HTML already carries the right `lang` (see +html.tsx); this keeps it right when
  // client navigation crosses between /en and the root.
  useEffect(() => {
    if (Platform.OS === "web") document.documentElement.lang = language;
  }, [language]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}

export function useLanguage(): Language {
  const { i18n: instance } = useTranslation();
  return isLanguage(instance.language) ? instance.language : defaultLanguage;
}
