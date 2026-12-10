import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { FOOTER } from "@/navigation/nav";

import SiteFooter from "../SiteFooter";

// A link that keeps its address, so the test can read where each one leads.
jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { role: "link", testID: href }, children),
  };
});

async function renderFooter(pathname: string) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <SiteFooter />
    </LanguageProvider>,
  );
}

type Node = { props?: Record<string, unknown>; children?: (Node | string)[] };
const nodes = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];

// Every address the footer leads to: what the mocked `Link` kept as the test id of its view.
const links = () =>
  nodes(screen.toJSON() as unknown as Node)
    .map((node) => node.props?.testID)
    .filter((href): href is string => typeof href === "string");

describe("FOOTER", () => {
  it("is the six links, in order, with the translation key of each label", () => {
    expect(FOOTER).toEqual([
      { label: "footer.faq", href: "/prasanja" },
      { label: "footer.assumptions", href: "/presmetaj#pretpostavki" },
      { label: "footer.sources", href: "/izvori" },
      { label: "footer.funding", href: "/za-nas#finansii" },
      { label: "footer.changelog", href: "/za-nas#dnevnik" },
      { label: "footer.privacy", href: "/privatnost" },
    ]);
  });
});

describe("SiteFooter", () => {
  it("shows the caption, the six links with their anchors, and the licence line", async () => {
    await renderFooter("/");

    expect(screen.getByText(/^Пензија 2060 е граѓанска иницијатива/)).toBeTruthy();
    expect(links()).toEqual([
      "/prasanja",
      "/presmetaj#pretpostavki",
      "/izvori",
      "/za-nas#finansii",
      "/za-nas#dnevnik",
      "/privatnost",
    ]);
    for (const label of [
      "Прашања и одговори",
      "Претпоставки",
      "Извори",
      "Како сме финансирани",
      "Грешки и промени",
      "Приватност",
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText("Содржината е CC BY 4.0, кодот MIT.")).toBeTruthy();
  });

  it("links to the English pages under /en, keeping each anchor", async () => {
    await renderFooter("/en/recept");

    expect(links()).toEqual([
      "/en/prasanja",
      "/en/presmetaj#pretpostavki",
      "/en/izvori",
      "/en/za-nas#finansii",
      "/en/za-nas#dnevnik",
      "/en/privatnost",
    ]);
    expect(screen.getByText("Mistakes and changes")).toBeTruthy();
    expect(screen.getByText("The content is CC BY 4.0, the code MIT.")).toBeTruthy();
  });
});
