// The English parts of the two plain-text files that hold both languages. Pure, so a test can
// read them; used by `scripts/en-audit.ts`.

/** The line `llms.txt` writes in front of its English half (see `llmsTxt`). */
export const EN_MARKER = "<!-- en -->";

/**
 * `llms.txt` from the marker to the `## Full` heading: the English description and the `## Pages`
 * section. What follows is the pointer to llms-full.txt, which names both languages on one line.
 * Empty when the marker is missing, so the caller can report it.
 */
export function englishPartOfLlms(text: string): string {
  const at = text.indexOf(EN_MARKER);
  if (at < 0) return "";
  const rest = text.slice(at + EN_MARKER.length);
  const full = rest.search(/^## Full$/m);
  return (full < 0 ? rest : rest.slice(0, full)).trim();
}

const SEPARATOR = "\n\n---\n\n";

/**
 * The documents of `llms-full.txt` whose `HTML:` address is an English page (`/en` or `/en/...`),
 * one string each. Each document's front matter carries `· HTML: <address>` on its first line
 * under the heading.
 */
export function englishDocumentsOfFull(text: string): string[] {
  return text.split(SEPARATOR).filter((document) => {
    const address = /· HTML: (\S+)/.exec(document)?.[1];
    if (address === undefined) return false;
    const path = address.replace(/^[a-z]+:\/\/[^/]+/i, "");
    return /^\/en(?:[/?#]|$)/.test(path);
  });
}
