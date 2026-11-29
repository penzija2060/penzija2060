// Official Macedonian romanisation, simplified (no diacritics): the same table Tenderko uses for
// the slugs of its company pages.
const MK_TO_LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  ѓ: "gj",
  е: "e",
  ж: "zh",
  з: "z",
  ѕ: "dz",
  и: "i",
  ј: "j",
  к: "k",
  л: "l",
  љ: "lj",
  м: "m",
  н: "n",
  њ: "nj",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  ќ: "kj",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "ch",
  џ: "dzh",
  ш: "sh",
};

const MAX_LENGTH = 80;

// Quotation marks and apostrophes disappear (O'Brien is "obrien"); every other run of characters
// that is not a letter or digit is one hyphen.
const QUOTES = /[„“”"'’‘«»`]/g;

/**
 * The part of an address that names an endorsement: Cyrillic transliterated, Latin letters
 * lower-cased and stripped of accents, words joined by single hyphens, at most 80 characters, cut
 * at a word. Empty when the name has no letter or digit in it. Uniqueness is the repository's job.
 */
export function slugify(name: string): string {
  const latin = [...name.normalize("NFC").toLowerCase()]
    .map((char) => MK_TO_LATIN[char] ?? char)
    .join("");
  // After the table, because the decomposed form of ѓ and ќ would lose their accent.
  const slug = latin
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(QUOTES, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= MAX_LENGTH) return slug;

  const cut = slug.slice(0, MAX_LENGTH);
  const atWord = slug.charAt(MAX_LENGTH) === "-" ? cut : cut.slice(0, cut.lastIndexOf("-"));
  return (atWord || cut).replace(/-+$/, "");
}
