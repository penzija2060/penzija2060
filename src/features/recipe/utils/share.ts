import type { Language } from "@/i18n/languages";

// The pre-rendered card of a step (1200×630, `pnpm share:render`): `/share/step-3.png`, and
// `/share/step-3-en.png` for English.
export const stepShareImage = (n: number, language: Language) =>
  `/share/step-${n}${language === "en" ? "-en" : ""}.png`;
