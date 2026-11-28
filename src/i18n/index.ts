import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { en } from "./en";
import { defaultLanguage } from "./languages";
import { mk } from "./mk";

// The shared instance stays Macedonian. Each request or page gets its own clone from
// `LanguageProvider`, so one visitor's language never leaks into another's render.
void i18n.use(initReactI18next).init({
  resources: {
    mk: { translation: mk },
    en: { translation: en },
  },
  lng: defaultLanguage,
  fallbackLng: defaultLanguage,
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
