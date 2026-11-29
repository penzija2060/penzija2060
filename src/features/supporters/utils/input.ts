import { defaultLanguage, isLanguage, type Language } from "@/i18n/languages";
import { stripLanguage } from "@/i18n/route";

// Reads what the join form posts. Anything unexpected becomes the safe default; it is never stored
// as received.

export const parseLanguage = (value: unknown): Language =>
  typeof value === "string" && isLanguage(value) ? value : defaultLanguage;

// A language that was sent but is not one of ours: refused outright. A missing one (an old page, a
// client that never sends it) is not unknown, it is the default.
export const isUnknownLanguage = (value: unknown): boolean =>
  value !== undefined && !(typeof value === "string" && isLanguage(value));

// The page a pledge was made from, as stored: the Macedonian path, nothing else. A query or hash
// (a shared calculator link carries someone's age and pay) never reaches the database, and neither
// does anything that is not a plain path.
export function cleanSource(value: unknown): string {
  if (typeof value !== "string") return "/";
  const path = value.split(/[?#]/)[0] ?? "";
  if (!/^\/(?!\/)[A-Za-z0-9/_.-]{0,79}$/.test(path)) return "/";
  return stripLanguage(path);
}
