import i18n from "@/i18n";
import { formatNumber } from "@/i18n/format";
import { languages, type Language } from "@/i18n/languages";

// Below this many confirmed supporters the page frames the count as a step towards the first
// hundred ("42 од првите 100"), because a bare small number reads as failure.
const FIRST_SUPPORTERS = 100;

/**
 * The supporter count as the home page words it: a `value` to set large and the `label` that
 * follows it. Below 100 the value carries the target ("42 од првите 100") and the label is the
 * plural that goes with "100". From 100 the value is the grouped count and the label is the noun
 * in the form that count takes ("101 поддржувач", "111 поддржувачи"), which the plural key
 * `home.supporters` knows; its `{{count}}` is blanked so only the noun is left.
 *
 * Takes the language rather than reading a hook, so a loader, a card or a test can call it.
 */
export function supporterLabel(
  count: number,
  language: Language,
): { value: string; label: string } {
  const t = i18n.getFixedT(language);
  if (count < FIRST_SUPPORTERS) {
    return { value: t("home.supportersFirst", { count }), label: t("home.supportersLabel") };
  }
  return {
    value: formatNumber(count, languages[language].separators),
    label: t("home.supporters", { count, replace: { count: "" } }).trim(),
  };
}

/**
 * Splits "10 места" or "42 од првите 100" into the figure (set large) and the words after it (set
 * small). Text that does not start with a number is all figure: "1.247" has nothing after it.
 */
export function splitCount(text: string): { figure: string; rest: string } {
  const match = /^(\d[\d.,]*)\s*(.*)$/.exec(text);
  return match ? { figure: match[1] ?? text, rest: match[2] ?? "" } : { figure: text, rest: "" };
}
