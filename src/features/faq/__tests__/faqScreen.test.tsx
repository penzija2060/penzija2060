import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { sourceById } from "@/features/sources/data/sources";
import LanguageProvider from "@/i18n/provider";
import { languages, type Language } from "@/i18n/languages";

import FaqScreen from "../components/FaqScreen";
import { FAQ, faqAnswer } from "../data/faq";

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

async function renderFaq(language: Language) {
  jest.mocked(usePathname).mockReturnValue(language === "en" ? "/en/prasanja" : "/prasanja");
  await render(
    <LanguageProvider>
      <FaqScreen />
    </LanguageProvider>,
  );
}

const nodes = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];
const strings = (node: Node | string | null): string[] =>
  node === null
    ? []
    : typeof node === "string"
      ? [node]
      : (node.children ?? []).flatMap((child) => strings(child));
const tree = () => screen.toJSON() as unknown as Node;
const prop = (name: string) =>
  nodes(tree())
    .map((node) => node.props?.[name])
    .filter((value): value is string => typeof value === "string");

// The answers are paragraphs too; the updated line is the one that starts with its word.
const updatedLines = (word: string) =>
  screen
    .getAllByRole("paragraph")
    .filter((node) => String(node.props.children).startsWith(`${word} `));

const headings = (level: number) =>
  screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === level);

describe("the FAQ page", () => {
  it("has one h1 and one h2 per question, in order", async () => {
    await renderFaq("mk");

    expect(headings(1)).toHaveLength(1);
    expect(headings(1)[0]).toHaveTextContent("Прашања и одговори");
    expect(headings(2).map((h) => h.props.children)).toEqual(FAQ.map((e) => e.question.mk));
  });

  it("gives every question an anchor, once", async () => {
    await renderFaq("mk");

    const ids = prop("nativeID");
    for (const entry of FAQ) expect(ids.filter((id) => id === entry.id)).toHaveLength(1);
  });

  it("shows each composed answer and links its sources to their entries on /izvori", async () => {
    await renderFaq("mk");

    for (const entry of FAQ) expect(screen.getByText(faqAnswer(entry, "mk"))).toBeTruthy();
    const links = prop("testID");
    for (const id of new Set(FAQ.flatMap((e) => e.sourceIds))) {
      expect(links).toContain(`/izvori#${id}`);
    }
  });

  it("ends with the updated line", async () => {
    await renderFaq("mk");

    expect(updatedLines("Ажурирано")).toHaveLength(1);
  });

  it("is in English under /en, with no Cyrillic but the brand, the toggle and source titles", async () => {
    await renderFaq("en");

    expect(headings(1)[0]).toHaveTextContent("Questions and answers");
    expect(headings(2).map((h) => h.props.children)).toEqual(FAQ.map((e) => e.question.en));
    expect(prop("testID")).toContain("/en/izvori#mapas-ar-2024");
    expect(updatedLines("Updated")).toHaveLength(1);

    const titles = new Set(
      FAQ.flatMap((e) => e.sourceIds).map((id) => sourceById(id)?.title.en ?? ""),
    );
    // The header's wordmark sets "Пензија" apart from "2060"; the language toggle names "МК".
    const chrome = new Set(["Пензија", languages.mk.label]);
    const cyrillic = strings(tree())
      .filter((text) => !titles.has(text) && !chrome.has(text))
      .map((text) => text.replaceAll("Пензија 2060", ""))
      .filter((text) => /\p{Script=Cyrillic}/u.test(text));
    expect(cyrillic).toEqual([]);
  });
});
