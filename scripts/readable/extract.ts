// Reads a page the way a chatbot's fetcher does: Readability picks the article, then a strict
// textContent-like walk turns it into lines. A `div` is a block and ends a line; a space is
// written only between the cells of a real <table>, so components must keep a row together.
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

const BLOCKS = new Set([
  "P",
  "LI",
  "TR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "DIV",
  "SECTION",
  "ARTICLE",
  "BLOCKQUOTE",
  "UL",
  "OL",
  "TABLE",
  "BR",
]);
const MIN_ARTICLE = 500;
const SKIPPED = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

type Node = {
  nodeType: number;
  nodeName: string;
  textContent: string | null;
  childNodes: ArrayLike<Node>;
};

function walk(node: Node, out: string[]): void {
  if (node.nodeType === 3) {
    // Source line breaks are plain whitespace; only the walk itself ends a line.
    out.push((node.textContent ?? "").replace(/\s+/g, " "));
    return;
  }
  if (node.nodeType !== 1 || SKIPPED.has(node.nodeName)) return;
  for (const child of Array.from(node.childNodes)) walk(child, out);
  if (node.nodeName === "TH" || node.nodeName === "TD") out.push(" ");
  if (BLOCKS.has(node.nodeName)) out.push("\n");
}

function linesOf(root: Node): string {
  const out: string[] = [];
  walk(root, out);
  return out
    .join("")
    .split("\n")
    .map((line) => line.replace(/[ \t\r\f\v]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

export function extractText(html: string, url: string): { title: string; text: string } {
  const { document } = parseHTML(html);
  const title = document.title || "";
  // A page with a <main> landmark is read from it, as landmark-aware extractors do: Readability
  // alone keeps whichever block of the page scores best (on a page of cards, the cards) and drops
  // the heading, the facts and the updated line around it.
  const main = document.querySelector("main");
  if (main && (main.textContent ?? "").length >= MIN_ARTICLE) {
    return { title, text: linesOf(main as unknown as Node) };
  }
  // Readability mutates the document it is given, so it gets a second parse.
  const copy = parseHTML(html).document;
  // linkedom documents carry no URL of their own, and Readability reads it for relative links.
  Object.defineProperty(copy, "baseURI", { value: url, configurable: true });
  const article = new Readability(copy as unknown as Document).parse();

  const readTitle = article?.title || title;
  // Under its 500-character threshold Readability does not return null, it returns its best
  // attempt, which on a short page is the whole body with the navigation; so a short result is
  // treated as no result.
  if (article?.content && (article.length ?? 0) >= MIN_ARTICLE) {
    const root = parseHTML(`<!doctype html><html><body>${article.content}</body></html>`).document;
    return { title: readTitle, text: linesOf(root.body as unknown as Node) };
  }
  const root = document.querySelector("main") ?? document.body;
  return { title, text: linesOf(root as unknown as Node) };
}

// Each part, in order, on one line of `text`. Whitespace (the no-break space included) is
// collapsed on both sides, since the walk collapses it in the text.
export function hasOnLine(text: string, ...parts: string[]): boolean {
  const needles = parts.map((part) => part.replace(/\s+/g, " ").trim());
  return text.split("\n").some((line) => {
    let from = 0;
    for (const part of needles) {
      const at = line.indexOf(part, from);
      if (at === -1) return false;
      from = at + part.length;
    }
    return true;
  });
}
