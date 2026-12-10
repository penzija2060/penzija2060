import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import { displayHost } from "@/lib/webAddress";

import SourcesScreen from "../components/SourcesScreen";
import { SOURCES, sourceById } from "../data/sources";
import { sortSources } from "../utils/order";
import { sourceUsage } from "../utils/usage";

// A link that keeps its address, so the tests can read where the page leads.
jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { role: "link", testID: href }, children),
  };
});

type Node = { type?: string; props?: Record<string, unknown>; children?: (Node | string)[] };

async function renderSources(pathname = "/izvori") {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <SourcesScreen />
    </LanguageProvider>,
  );
}

const nodes = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];
const anchors = () =>
  nodes(screen.toJSON() as unknown as Node)
    .map((node) => node.props?.nativeID)
    // "page" is the id of <main> (see Page), not a card.
    .filter((id): id is string => typeof id === "string" && id !== "page");
const cardOf = (id: string) => {
  const found = nodes(screen.toJSON() as unknown as Node).find(
    (node) => node.props?.nativeID === id,
  );
  return must(found, `the card of ${id}`);
};
// The card's own text, concatenated, and every address in it.
const textIn = (node: Node | string): string =>
  typeof node === "string" ? node : (node.children ?? []).map(textIn).join("");
const hrefsIn = (node: Node) =>
  nodes(node)
    .map((child) => child.props?.testID)
    .filter((href): href is string => typeof href === "string");

describe("the sources page", () => {
  it("has one h1 and the count of the sources, with the plural", async () => {
    await renderSources();

    const h1s = screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 1);
    expect(h1s.map((node) => node.props.children)).toEqual(["Извори"]);
    expect(SOURCES.length).toBeGreaterThan(20);
    expect(screen.getByText(new RegExp(`^${SOURCES.length} извор`))).toBeTruthy();
  });

  it("says the count in English too", async () => {
    await renderSources("/en/izvori");

    expect(screen.getByText(`${SOURCES.length} sources`)).toBeTruthy();
  });

  it("has a card for every source, anchored by its id, once", async () => {
    await renderSources();

    const found = anchors();
    expect(found.slice().sort()).toEqual(SOURCES.map((source) => source.id).sort());
    expect(new Set(found).size).toBe(found.length);
  });

  it("sorts the cards by publisher, then by title in the language of the page", async () => {
    await renderSources();

    const expected = sortSources(SOURCES, "mk").map((source) => source.id);
    expect(anchors()).toEqual(expected);
  });

  it("gives each card the full title as an h2, the publisher, the day it was checked, a link that opens the source with its host, and a button that copies the address", async () => {
    await renderSources();
    const source = must(sourceById("mapas-ar-2024"));
    const card = cardOf("mapas-ar-2024");

    const text = textIn(card);
    expect(text).toContain(source.title.mk);
    expect(text).toContain(`Издавач: ${source.publisher}`);
    expect(text).toContain("Проверено 27.11.2026");
    // The host is read, and the full address is on the page as text for readers that strip links.
    expect(text).toContain(displayHost(source.url));
    expect(text).toContain(source.url);
    expect(screen.getAllByRole("button", { name: "Копирај ја адресата" }).length).toBeGreaterThan(
      0,
    );
    expect(hrefsIn(card)).toContain(source.url);
    const heading = nodes(card).find((node) => node.props?.["aria-level"] === 2);
    expect(textIn(must(heading))).toBe(source.title.mk);
  });

  it("lists the pages that cite a source as links, in the language of the page", async () => {
    await renderSources();
    const card = cardOf("mapas-ar-2024");
    const usage = sourceUsage("mapas-ar-2024");

    expect(textIn(card)).toContain("Користен на");
    expect(hrefsIn(card)).toEqual(expect.arrayContaining(usage.map((u) => u.href)));
    expect(hrefsIn(card)).toContain("/recept/3");
    expect(textIn(card)).toContain("Чекор 3");
  });

  it("links under /en in English, with the English names of the pages", async () => {
    await renderSources("/en/izvori");
    const card = cardOf("mapas-ar-2024");

    expect(hrefsIn(card)).toContain("/en/recept/3");
    expect(hrefsIn(card)).toContain("/en/presmetaj#pretpostavki");
    expect(textIn(card)).toContain("Used on");
    expect(textIn(card)).toContain("Step 3");
    expect(textIn(card)).toContain("Calculator");
    expect(textIn(card)).toContain(must(sourceById("mapas-ar-2024")).title.en);
  });

  it("shows a repository path as text, never as a link", async () => {
    await renderSources();
    const internal = SOURCES.filter((source) => source.url.startsWith("docs/"));
    expect(internal.length).toBeGreaterThan(0);

    for (const source of internal) {
      const card = cardOf(source.id);
      expect(textIn(card)).toContain(source.url);
      expect(hrefsIn(card).filter((href) => href === source.url)).toEqual([]);
    }
  });

  it("opens every other source in a new tab without handing a script address to the browser", async () => {
    await renderSources();

    for (const source of SOURCES.filter((s) => s.url.startsWith("https://"))) {
      expect(hrefsIn(cardOf(source.id))).toContain(source.url);
    }
    expect(
      nodes(screen.toJSON() as unknown as Node).filter((node) =>
        String(node.props?.testID ?? "").match(/^(javascript|data|vbscript):/i),
      ),
    ).toEqual([]);
  });
});

describe("the address of a source", () => {
  it("is shown in full as text", async () => {
    await renderSources();
    const { url } = must(sourceById("mapas-ar-2024"));
    expect(screen.getByText(url)).toBeTruthy();
  });
});
