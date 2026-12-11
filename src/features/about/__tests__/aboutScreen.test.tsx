import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { mailto } from "@/lib/contact";

import AboutScreen from "../components/AboutScreen";
import { CHANGELOG } from "../data/changelog";
import type { AboutData } from "../loader";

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

const EMAIL = "kontakt@primer.example";
const REPOSITORY = "https://github.com/primer/penzija-2060";

const data = (overrides: Partial<AboutData> = {}): AboutData => ({
  language: "mk",
  contactEmail: EMAIL,
  repositoryUrl: REPOSITORY,
  ...overrides,
});

async function renderAbout(value: AboutData, pathname = "/za-nas") {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <AboutScreen data={value} />
    </LanguageProvider>,
  );
}

const nodes = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];
// The ids the page's views carry, which a link's hash names.
const anchors = () =>
  nodes(screen.toJSON() as unknown as Node)
    .map((node) => node.props?.nativeID)
    .filter((id): id is string => typeof id === "string");

const h1s = () => screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 1);
const h2s = () => screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 2);
// Every address the page leads to: what the mocked `Link` kept as the test id of its view.
const links = () =>
  nodes(screen.toJSON() as unknown as Node)
    .map((node) => node.props?.testID)
    .filter((href): href is string => typeof href === "string");

describe("the page", () => {
  it("has one h1, and a lead that says the maintainer works in Skopje", async () => {
    await renderAbout(data());

    const [title, ...others] = h1s();
    expect(others).toHaveLength(0);
    expect(title).toHaveTextContent("За нас. Засега, за мене.");
    expect(screen.getByText(/програмер што работи во Скопје/)).toBeTruthy();
    expect(screen.queryByText(/од Скопје/)).toBeNull();
  });

  it("has the six cards, as h2, in the order of the mock's two columns", async () => {
    await renderAbout(data());

    expect(h2s().map((heading) => heading.props.children)).toEqual([
      "Како сме финансирани",
      "Што правиме со твојата е-пошта",
      "Грешки и промени",
      "Основачка група",
      "Лиценца и податоци",
      "Најде грешка?",
    ]);
  });

  it("is in English under /en", async () => {
    await renderAbout(data({ language: "en" }), "/en/za-nas");

    expect(h1s()[0]).toHaveTextContent("About us. For now, about me.");
    expect(screen.getByText(/a programmer who works in Skopje/)).toBeTruthy();
    expect(screen.getByText("Write to me")).toBeTruthy();
    expect(screen.getByText("Found a mistake?")).toBeTruthy();
  });

  it("has the three anchors the footer and the site link to, once each", async () => {
    await renderAbout(data());

    const ids = anchors();
    for (const id of ["osnovachka", "finansii", "greska"]) {
      expect(ids.filter((found) => found === id)).toHaveLength(1);
    }
  });
});

describe("how we are funded", () => {
  it("shows the amount as a figure with its unit, and the promise to publish a donation first", async () => {
    await renderAbout(data());

    expect(screen.getByText("0")).toBeTruthy();
    expect(screen.getByText("денари")).toBeTruthy();
    expect(screen.getByText(/^Досега: 0 денари\. Хостингот е бесплатен/)).toBeTruthy();
    expect(
      screen.getByText(/ќе ја објавиме овде со износ и датум пред да ја потрошиме/),
    ).toBeTruthy();
  });

  it("glues the amount and its unit with a no-break space in the text", async () => {
    await renderAbout(data());
    // The matcher folds every kind of space into one, so the raw text is read instead.
    const text = screen.getByText(/^Досега: 0 денари/).props.children;
    expect(text).toContain("Досега: 0\u00A0денари.");
  });
});

describe("the mistakes log", () => {
  it("lists every correction, newest first, each with its day", async () => {
    await renderAbout(data());

    const days = screen.getAllByText(/^\d{2}\.\d{2}\.\d{4}$/).map((day) => day.props.children);
    expect(days).toEqual([
      "11.12.2026",
      "06.12.2026",
      "28.11.2026",
      "28.11.2026",
      "27.11.2026",
      "27.11.2026",
      "27.11.2026",
    ]);
    expect(CHANGELOG).toHaveLength(7);
    for (const entry of CHANGELOG) expect(screen.getByText(entry.text.mk)).toBeTruthy();

    // The first line of the first entry comes before the first line of the last.
    const all = nodes(screen.toJSON() as unknown as Node);
    const text = (node: Node | string): string =>
      typeof node === "string" ? node : (node.children ?? []).map(text).join("");
    const whole = all.length > 0 ? text(all[0] as Node) : "";
    expect(whole.indexOf("Бројките на калкулаторот")).toBeLessThan(
      whole.indexOf("Просечната бруто-плата во 2006"),
    );
  });

  it("is in English under /en, with the same days", async () => {
    await renderAbout(data({ language: "en" }), "/en/za-nas");

    // The card's title and the footer's link to it.
    expect(screen.getAllByText("Mistakes and changes")).toHaveLength(2);
    expect(screen.getByText(CHANGELOG[0]?.text.en ?? "")).toBeTruthy();
    expect(screen.getAllByText("28 November 2026")).toHaveLength(2);
  });
});

describe("writing to the maintainer", () => {
  it("opens an email to the contact address from the founding group's button", async () => {
    await renderAbout(data());

    expect(screen.getByRole("button", { name: "Пиши ми" })).toBeTruthy();
    expect(links()).toContain(mailto(EMAIL, "Основачка група"));
  });

  it("shows the address and a copy button on the mistake card, linked with its own subject", async () => {
    await renderAbout(data());

    expect(screen.getByText(EMAIL)).toBeTruthy();
    expect(links()).toContain(mailto(EMAIL, "Грешка на страницата"));
    expect(screen.getByRole("button", { name: "Копирај" })).toBeTruthy();
  });

  it("shows the word 'Контакт' and no address, link or placeholder when none is configured", async () => {
    await renderAbout(data({ contactEmail: null }));

    expect(screen.getAllByText("Контакт")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Пиши ми" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Копирај" })).toBeNull();
    expect(links().filter((href) => href.startsWith("mailto:"))).toEqual([]);
    expect(screen.queryByText(/@/)).toBeNull();
  });
});

describe("the licence card", () => {
  it("links the repository when there is one, as a link that opens in a new tab", async () => {
    await renderAbout(data());

    const link = screen.getByRole("link", { name: /Репозиториумот/ });
    expect(link.props.hrefAttrs).toEqual({
      target: "_blank",
      rel: "noopener noreferrer nofollow",
    });
    expect(links()).toContain(REPOSITORY);
  });

  it("has no link, and says nothing about a repository, until it exists", async () => {
    await renderAbout(data({ repositoryUrl: null }));

    expect(screen.queryByText("Репозиториумот")).toBeNull();
    expect(links()).not.toContain(REPOSITORY);
  });

  it("never turns a repository address that is not http(s) into a link", async () => {
    await renderAbout(data({ repositoryUrl: "javascript:alert(1)" }));

    expect(links().filter((href) => href.startsWith("javascript:"))).toEqual([]);
  });

  it.each([
    [
      "mk",
      /data\/mps\.csv не е под CC BY 4\.0.*порталот за отворени податоци на Собранието.*не наведува лиценца.*јавна информација/,
    ],
    [
      "en",
      /data\/mps\.csv is not under CC BY 4\.0.*open-data portal.*states no licence.*public information/,
    ],
  ] as const)("says in %s that data/mps.csv is not under CC BY 4.0", async (language, pattern) => {
    await renderAbout(data({ language }), language === "en" ? "/en/za-nas" : "/za-nas");

    expect(screen.getByText(pattern)).toBeTruthy();
  });
});
