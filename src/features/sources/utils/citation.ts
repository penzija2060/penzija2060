import type { Language } from "@/i18n/languages";

import type { Source } from "../data/sources";

/**
 * How a source is named where there is room for a line only (the step cards): its short citation,
 * or its publisher when it has none. A page with room cites the full `title`.
 */
export const shortCitation = (source: Source, language: Language): string =>
  source.short?.[language] ?? source.publisher;
