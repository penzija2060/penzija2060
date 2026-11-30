import type { Language } from "@/i18n/languages";
import { compareText } from "@/lib/compareText";

import type { Source } from "../data/sources";

/** The sources by publisher, then by title in `language`: the order of the sources page. */
export const sortSources = (sources: Source[], language: Language): Source[] =>
  [...sources].sort(
    (a, b) =>
      compareText(a.publisher, b.publisher) || compareText(a.title[language], b.title[language]),
  );
