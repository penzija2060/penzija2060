import { SOURCES, type Source } from "@/features/sources/data/sources";
import type { Language } from "@/i18n/languages";

import { DATA_AGENCIES } from "../data/home";

// The latest `checkedOn` among the sources whose id starts with `prefix` (ISO dates compare as
// text), or null when there are none.
export function latestCheckedOn(prefix: string, sources: Source[] = SOURCES): string | null {
  const dates = sources.filter((source) => source.id.startsWith(prefix)).map((s) => s.checkedOn);
  return dates.reduce<string | null>(
    (latest, date) => (latest && latest > date ? latest : date),
    null,
  );
}

/**
 * The data strip's agencies with the day each one's data was last checked, in the language's
 * names. An agency with no source on record is left out rather than shown without a date.
 */
export function dataDates(
  language: Language,
  sources: Source[] = SOURCES,
): { name: string; checkedOn: string }[] {
  return DATA_AGENCIES.flatMap(({ prefix, name }) => {
    const checkedOn = latestCheckedOn(prefix, sources);
    return checkedOn ? [{ name: name[language], checkedOn }] : [];
  });
}

/**
 * The sources the data strip's dates rest on: for each agency, the sources whose id starts with its
 * prefix and whose `checkedOn` is the latest one (the date `dataDates` shows). The sources page
 * lists the home page under each of them.
 */
export function dataStripSourceIds(sources: Source[] = SOURCES): string[] {
  return DATA_AGENCIES.flatMap(({ prefix }) => {
    const latest = latestCheckedOn(prefix, sources);
    return sources
      .filter((source) => source.id.startsWith(prefix) && source.checkedOn === latest)
      .map((source) => source.id);
  });
}
