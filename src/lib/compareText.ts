// The Macedonian alphabet, in its order. No locale-aware comparison is used anywhere: Chrome ships
// no `mk` collation data and falls back to another order than the server's, so a list was sorted
// one way in the server HTML and another once the page's script had run (a hydration mismatch and
// every item moving). This order is the same everywhere.
const ALPHABET = "абвгдѓежзѕијклљмнњопрстќуфхцчџш";

// Where a character sorts: spaces, digits and punctuation first, then the Macedonian letters in
// their order, then the Latin ones, then anything else by code point.
function rank(character: string): number {
  const code = character.codePointAt(0) ?? 0;
  const letter = ALPHABET.indexOf(character);
  if (letter !== -1) return 1000 + letter;
  if (code >= 97 && code <= 122) return 2000 + code;
  if (code < 128) return code;
  return 3000 + code;
}

/** Orders two texts by the Macedonian alphabet, ignoring case; the same on every device. */
export function compareText(a: string, b: string): number {
  const left = [...a.toLowerCase()];
  const right = [...b.toLowerCase()];
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const difference = rank(left[index] ?? "") - rank(right[index] ?? "");
    if (difference !== 0) return difference;
  }
  return left.length - right.length;
}
