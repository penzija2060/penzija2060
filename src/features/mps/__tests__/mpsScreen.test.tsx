import "@testing-library/react-native/matchers";

import { render, screen, within } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { I18nextProvider } from "react-i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { Platform } from "react-native";

import "@/bootstrap";
import i18n from "@/i18n";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import { sourceById } from "@/features/sources/data/sources";
import { MPS_SOURCE_ID } from "@/features/sources/utils/usage";

import { extractText } from "../../../../scripts/readable/extract";
import MpTable from "../components/MpTable";
import MpsScreen from "../components/MpsScreen";
import { MP_LETTER } from "../data/letter";
import type { MpRow, MpsData, Position } from "../types";

// A link that keeps its address, so the tests can read where the page leads.
jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useLocalSearchParams: jest.fn(),
    useGlobalSearchParams: jest.fn(() => ({})),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href, push }: { children: unknown; href: string; push?: boolean }) =>
      createElement(View, { role: "link", testID: href, push }, children),
  };
});

const NBSP = " ";
let counter = 0;
const row = (position: Position, overrides: Partial<MpRow> = {}): MpRow => {
  counter += 1;
  return {
    id: `mp-${counter}`,
    name: `Име Презиме ${counter}`,
    party: "ВЛЕН",
    constituency: "ИЕ 2",
    email: null,
    position,
    ...overrides,
  };
};
const answer = (position: Position, overrides: Partial<MpRow> = {}) =>
  row(position, {
    date: "2026-12-12",
    sourceUrl: "https://parlament.example/izjava",
    ...overrides,
  });

const data = (rows: MpRow[], overrides: Partial<MpsData> = {}): MpsData => ({
  language: "mk",
  rows,
  party: null,
  isSample: false,
  ...overrides,
});

async function renderMps(value: MpsData, pathname = "/pratenici") {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <MpsScreen data={value} />
    </LanguageProvider>,
  );
}

// The link the mocked `Link` wraps: its address is the wrapper's test id.
const hrefOf = (node: { parent: { props: { testID?: string } } | null }) =>
  must(node.parent, "the link's wrapper").props.testID;
// Containers with a `role` are not "accessible" elements to Testing Library, so they are found by
// their label.
const table = () => screen.getByLabelText("Пратеници");
const filter = (name = "Пратеничка група") => screen.getByLabelText(name);
const members = () => screen.queryAllByText(/^Име Презиме \d+$/);

const h1s = () => screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 1);
const MIXED = [
  answer("for", { name: "Ана Аноска" }),
  answer("for"),
  answer("against"),
  answer("partial"),
  row("no_reply", { letterSentAt: "2026-12-03T00:00:00.000Z" }),
  row("no_reply"),
  row("no_reply"),
];

describe("the page", () => {
  it("has one h1 and the lead, in Macedonian", async () => {
    await renderMps(data(MIXED));

    const [title, ...others] = h1s();
    expect(others).toHaveLength(0);
    expect(title).toHaveTextContent("Пратеници");
    expect(screen.getByText(/^На секој од 120 пратеници му го испративме/)).toBeTruthy();
  });

  it("is in English under /en", async () => {
    await renderMps(data(MIXED, { language: "en" }), "/en/pratenici");

    expect(h1s()[0]).toHaveTextContent("MPs");
    expect(screen.getByText("All groups")).toBeTruthy();
    expect(screen.getByText("Position")).toBeTruthy();
    expect(screen.getByText("Find your MP")).toBeTruthy();
  });

  it("says it is sample data, and only then", async () => {
    await renderMps(data(MIXED, { isSample: true }));
    expect(screen.getByText(/^Примерни редови со измислени имиња/)).toBeTruthy();
  });

  it("does not say so for real data", async () => {
    await renderMps(data(MIXED));
    expect(screen.queryByText(/Примерни редови/)).toBeNull();
  });
});

describe("the four tiles", () => {
  it("count the answers apart, each with its label glued to the number", async () => {
    await renderMps(data(MIXED));

    // Number, a no-break space, the label.
    expect(screen.getByText(`2${NBSP}за петте барања`)).toBeTruthy();
    expect(screen.getByText(`1${NBSP}против`)).toBeTruthy();
    expect(screen.getByText(`1${NBSP}за дел од нив`)).toBeTruthy();
    expect(screen.getByText(`3${NBSP}без одговор`)).toBeTruthy();
  });

  it("show a zero as a number of its own, not as a missing one", async () => {
    await renderMps(data([row("no_reply"), row("no_reply")]));

    expect(screen.getByText(`0${NBSP}за петте барања`)).toBeTruthy();
    expect(screen.getByText(`0${NBSP}против`)).toBeTruthy();
    expect(screen.getByText(`2${NBSP}без одговор`)).toBeTruthy();
  });

  it("group the digits with the language's separator", async () => {
    const many = Array.from({ length: 1234 }, () => row("no_reply"));
    await renderMps(data(many));

    expect(screen.getByText(`1.234${NBSP}без одговор`)).toBeTruthy();
  });

  it("say when the newest letter went out, under the no-reply tile", async () => {
    await renderMps(data(MIXED));
    expect(screen.getByText("писмото испратено 03.12.2026")).toBeTruthy();
  });

  it("carry no letter line while none has gone out: the page says that once, above the table", async () => {
    await renderMps(data([row("no_reply"), row("no_reply")]));

    expect(screen.getAllByText("писмото уште не е испратено")).toHaveLength(1);
    expect(within(table()).queryByText("писмото уште не е испратено")).toBeNull();
  });

  it("do not repeat that once a letter has gone out", async () => {
    await renderMps(data(MIXED));
    expect(screen.queryByText("писмото уште не е испратено")).toBeNull();
  });
});

describe("the line under the chips", () => {
  it("counts those on record: everyone whose latest position is not 'no reply'", async () => {
    await renderMps(data(MIXED));
    expect(screen.getByText("4 од 120 се изјасниле")).toBeTruthy();
  });

  it("frames none as an invitation, not a bare zero", async () => {
    await renderMps(data([row("no_reply")]));
    expect(screen.getByText("0 од 120 се изјасниле. Прашај го твојот.")).toBeTruthy();
  });
});

describe("the party chips", () => {
  const rows = [
    answer("for", { party: "Левица" }),
    answer("for", { party: "ВЛЕН" }),
    answer("for", { party: "ВЛЕН" }),
    answer("for", { party: "Европски фронт" }),
  ];

  it("lists 'all groups' first, then each group once, alphabetically, never by size", async () => {
    await renderMps(data(rows));

    const links = within(filter()).getAllByRole("link");
    expect(links.map(hrefOf)).toEqual([
      "/pratenici",
      "/pratenici?partija=%D0%92%D0%9B%D0%95%D0%9D",
      "/pratenici?partija=%D0%95%D0%B2%D1%80%D0%BE%D0%BF%D1%81%D0%BA%D0%B8%20%D1%84%D1%80%D0%BE%D0%BD%D1%82",
      "/pratenici?partija=%D0%9B%D0%B5%D0%B2%D0%B8%D1%86%D0%B0",
    ]);
    expect(links.map((link) => within(link).getByText(/./).props.children)).toEqual([
      "Сите групи",
      "ВЛЕН",
      "Европски фронт",
      "Левица",
    ]);
  });

  it("marks 'all groups' as the current one when there is no filter, and shows every member", async () => {
    await renderMps(data(rows));

    const links = within(filter()).getAllByRole("link");
    expect(links[0]?.props["aria-current"]).toBe("true");
    expect(links.slice(1).every((link) => link.props["aria-current"] === undefined)).toBe(true);
    expect(members()).toHaveLength(4);
  });

  it("marks the chosen group and shows only its members", async () => {
    await renderMps(data(rows, { party: "ВЛЕН" }));

    const links = within(filter()).getAllByRole("link");
    expect(links.map((link) => link.props["aria-current"])).toEqual([
      undefined,
      "true",
      undefined,
      undefined,
    ]);
    expect(members()).toHaveLength(2);
  });

  it("pushes a history entry, so Back returns to the filter that was before", async () => {
    await renderMps(data(rows));

    const links = within(filter()).getAllByRole("link");
    expect(links.map((link) => must(link.parent).props.push)).toEqual([true, true, true, true]);
  });

  it("keeps the tiles and the line on everybody while the table is filtered", async () => {
    await renderMps(data(rows, { party: "ВЛЕН" }));

    expect(screen.getByText(`4${NBSP}за петте барања`)).toBeTruthy();
    expect(screen.getByText("4 од 120 се изјасниле")).toBeTruthy();
  });

  it("links within the language: /en/pratenici in English", async () => {
    await renderMps(data(rows, { language: "en" }), "/en/pratenici");

    const links = within(filter("Parliamentary group")).getAllByRole("link");
    expect(hrefOf(must(links[0]))).toBe("/en/pratenici");
    expect(hrefOf(must(links[1]))).toBe("/en/pratenici?partija=%D0%92%D0%9B%D0%95%D0%9D");
  });
});

describe("the table", () => {
  it("has the four column headers; the group is a heading row, not a column", async () => {
    await renderMps(data(MIXED));

    for (const heading of ["Пратеник", "Изборна единица", "Став", "Датум и извор"]) {
      expect(screen.getByRole("columnheader", { name: heading })).toBeTruthy();
    }
    expect(screen.queryByRole("columnheader", { name: "Група" })).toBeNull();
  });

  it("groups the members under their parties, alphabetically, each with its count", async () => {
    await renderMps(
      data([
        answer("for", { party: "Левица" }),
        answer("for", { party: "ВЛЕН" }),
        row("no_reply", { party: "ВЛЕН" }),
        answer("for", { party: "Европски фронт" }),
      ]),
    );

    const groups = within(table()).getAllByRole("rowheader");
    expect(groups.map((node) => node.props.children)).toEqual(["ВЛЕН", "Европски фронт", "Левица"]);
    expect(within(table()).getByText("2 пратеници")).toBeTruthy();
    expect(within(table()).getAllByText("1 пратеник")).toHaveLength(2);
    // The rows of a group follow its heading in the group's own row group: the heading row and
    // the group's two members.
    const rowGroup = must(groups[0]?.parent?.parent);
    expect(rowGroup.props.role).toBe("rowgroup");
    expect(rowGroup.children).toHaveLength(3);
    expect(within(rowGroup).getAllByText(/^Име Презиме/)).toHaveLength(2);
  });

  it("counts the members of a group in English too", async () => {
    await renderMps(data([answer("for"), answer("for")], { language: "en" }), "/en/pratenici");
    expect(within(screen.getByLabelText("MPs")).getByText("2 MPs")).toBeTruthy();
  });

  it("gives every position a chip with a word in it, never a colour alone", async () => {
    await renderMps(data([answer("for"), answer("against"), answer("partial"), row("no_reply")]));

    for (const word of ["за", "против", "делумно", "без одговор"]) {
      expect(within(table()).getAllByText(word).length).toBeGreaterThan(0);
    }
  });

  it("shows the name and the constituency of a member under the heading of their group", async () => {
    await renderMps(
      data([answer("for", { name: "Ана Аноска", party: "Левица", constituency: "ИЕ 5" })]),
    );

    expect(screen.getByText("Ана Аноска")).toBeTruthy();
    const line = must(screen.getByText("Ана Аноска").parent?.parent?.parent);
    // Once under the name (the phone layout) and once in its own column (from md): the two are
    // in the HTML and a media query shows one.
    expect(within(line).getAllByText("ИЕ 5")).toHaveLength(2);
    expect(within(line).queryByText("Левица")).toBeNull();
    expect(within(table()).getByRole("rowheader", { name: "Левица" })).toBeTruthy();
  });

  it("shows the date and links the source of an answer", async () => {
    await renderMps(
      data([
        answer("for", { date: "2026-12-12", sourceUrl: "https://www.parlament.example/izjava" }),
      ]),
    );

    expect(screen.getAllByText("12.12.2026,").length).toBeGreaterThan(0);
    const link = must(screen.getAllByRole("link", { name: /parlament\.example/ })[0]);
    expect(hrefOf(link)).toBe("https://www.parlament.example/izjava");
    expect(link.props.hrefAttrs).toEqual({ target: "_blank", rel: "noopener noreferrer" });
  });

  it("never makes a link of a source that is not a web address", async () => {
    await renderMps(data([answer("for", { sourceUrl: "javascript:alert(1)" })]));

    expect(screen.queryAllByRole("link", { name: /javascript/ })).toHaveLength(0);
    expect(screen.queryByTestId("javascript:alert(1)")).toBeNull();
  });

  it("says when the letter went out for a member who has not answered", async () => {
    await renderMps(data([row("no_reply", { letterSentAt: "2026-12-03T10:00:00.000Z" })]));
    expect(screen.getByText("писмо 03.12.2026")).toBeTruthy();
  });

  it("leaves the source cell empty for one the letter has not reached, instead of repeating it", async () => {
    await renderMps(
      data([row("no_reply"), row("no_reply", { letterSentAt: "2026-12-03T10:00:00.000Z" })]),
    );

    expect(within(table()).queryByText("писмото уште не е испратено")).toBeNull();
    expect(within(table()).getAllByText(/^писмо/)).toHaveLength(1);
  });

  it("has no letter line for a member who answered, whatever their rows say", async () => {
    await renderMps(data([answer("for", { letterSentAt: "2026-12-03T10:00:00.000Z" })]));
    expect(within(table()).queryByText(/^писмо/)).toBeNull();
  });
});

describe("ask your MP", () => {
  it("has the title as the page's second-level heading, the intro with its source and date", async () => {
    await renderMps(data(MIXED));

    const title = screen.getByText("Прашај го твојот пратеник");
    expect(title.props["aria-level"]).toBe(2);
    expect(
      screen.getByText(/46.пратеници, не сите 120\. Податоци од pratenici\.mk, 08\.01\.2026\./),
    ).toBeTruthy();
  });

  it("links to the contact offices on pratenici.mk, in a new tab, in the page's language", async () => {
    await renderMps(data(MIXED));

    const button = screen.getByRole("button", { name: "Најди го твојот пратеник" });
    expect(hrefOf(button)).toBe("https://pratenici.mk/offices/");
    expect(button.props.hrefAttrs).toEqual({ target: "_blank", rel: "noopener noreferrer" });
  });

  it("links to the English page of pratenici.mk under /en", async () => {
    await renderMps(data(MIXED, { language: "en" }), "/en/pratenici");
    expect(hrefOf(screen.getByRole("button", { name: "Find your MP" }))).toBe(
      "https://pratenici.mk/en/offices/",
    );
  });

  it("shows the letter in the page's language, with its brackets to fill in, and a button to copy it", async () => {
    await renderMps(data(MIXED));

    expect(screen.getByText("Прашање од избирач: петте барања за пензискиот систем")).toBeTruthy();
    expect(screen.getByText(/^Почитувани,/, { exact: false })).toBeTruthy();
    expect(screen.getByText(/\[Име и презиме\]/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Копирај го писмото" })).toBeTruthy();
  });

  it("has the letter in English under /en", async () => {
    await renderMps(data(MIXED, { language: "en" }), "/en/pratenici");

    expect(
      screen.getByText("A question from a voter: the five demands on the pension system"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy the letter" })).toBeTruthy();
  });
});

// The anchor and the disclosure are plain `a` and `details` elements, which only the web renders.
// The test environment's `window` has no `location`, which the web build always has.
describe("on the web", () => {
  type Node = {
    type: string;
    props?: Record<string, unknown>;
    children?: (Node | string)[] | null;
  };
  const nodes = (node: Node | string | null): Node[] =>
    node === null || typeof node === "string"
      ? []
      : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];
  const textIn = (node: Node | string): string =>
    typeof node === "string" ? node : (node.children ?? []).map(textIn).join("");

  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "web");
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderWeb(value: MpsData) {
    jest.mocked(usePathname).mockReturnValue("/pratenici");
    await render(
      <I18nextProvider i18n={i18n.cloneInstance({ lng: value.language, initAsync: false })}>
        <MpsScreen data={value} />
      </I18nextProvider>,
    );
    return nodes(screen.toJSON() as unknown as Node);
  }
  const downloads = (all: Node[]) =>
    all.filter((node) => node.type === "a" && node.props?.download !== undefined);

  it("offers the table as one download, a plain link to the file of everybody", async () => {
    const all = await renderWeb(data(MIXED));

    expect(downloads(all).map((node) => [node.props?.href, node.props?.download])).toEqual([
      ["/api/csv/pratenici", "pratenici-penzija-2060.csv"],
    ]);
    expect(screen.getByText("Преземи CSV")).toBeTruthy();
  });

  it("carries the group the table is filtered to", async () => {
    const all = await renderWeb(data([answer("for", { party: "ВЛЕН" })], { party: "ВЛЕН" }));

    expect(downloads(all).map((node) => node.props?.href)).toEqual([
      "/api/csv/pratenici?partija=%D0%92%D0%9B%D0%95%D0%9D",
    ]);
  });

  it("offers the file in English as well, under the same address", async () => {
    const all = await renderWeb(data(MIXED, { language: "en" }));

    expect(downloads(all).map((node) => node.props?.href)).toEqual(["/api/csv/pratenici"]);
    expect(screen.getByText("Download CSV")).toBeTruthy();
  });

  it("keeps the letter in a closed disclosure, and the copy button outside it", async () => {
    const all = await renderWeb(data(MIXED));

    const details = must(all.find((node) => node.type === "details"));
    expect(textIn(details)).toContain("Писмото");
    expect(textIn(details)).toContain("Почитувани,");
    expect(details.props?.open).toBeUndefined();
    expect(
      within(screen.getByRole("button", { name: "Копирај го писмото" })).getByText(
        "Копирај го писмото",
      ),
    ).toBeTruthy();
    expect(
      all
        .filter((node) => node.type === "details")
        .flatMap((node) => nodes(node))
        .some((node) => node.props?.role === "button"),
    ).toBe(false);
  });
});

describe("writing to a member", () => {
  it("shows the address and a mailto link with the letter's subject", async () => {
    await renderMps(data([answer("for", { name: "Ана Аноска", email: "a@sobranie.mk" })]));

    expect(screen.getByText("a@sobranie.mk")).toBeTruthy();
    const link = screen.getByLabelText("Пиши на Ана Аноска");
    expect(link.props.href).toBe(
      `mailto:a@sobranie.mk?subject=${encodeURIComponent(MP_LETTER.subject.mk)}`,
    );
  });

  it("shows a dash and no link for a member without an address", async () => {
    await renderMps(data([answer("for", { name: "Ана Аноска", email: null })]));

    expect(screen.queryByLabelText(/^Пиши на/)).toBeNull();
    expect(screen.getByText(/—/)).toBeTruthy();
  });

  it("says where the addresses come from and when it was checked", async () => {
    await renderMps(data(MIXED));

    const source = must(sourceById(MPS_SOURCE_ID));
    expect(screen.getByText(/отворените податоци на Собранието, проверено/)).toBeTruthy();
    expect(
      screen.getByText(new RegExp(source.checkedOn.split("-").reverse().join("\\."))),
    ).toBeTruthy();
  });

  it("keeps each name and its own address on one line of the extracted text", () => {
    const warn = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <MpTable
          rows={[
            answer("for", { name: "A Прв", email: "a@sobranie.mk" }),
            answer("for", { name: "B Втор", email: "b@sobranie.mk" }),
          ]}
        />
      </LanguageProvider>,
    );
    warn.mockRestore();
    const { text } = extractText(`<html><body><main>${html}</main></body></html>`, "http://x/");

    // Under jest-expo the host views are not divs, so the extractor cannot split lines here (the
    // built page is read by `pnpm readable`, rule R6); what is checked is the order and the
    // pairing: each name is followed by its own address, nothing between them but the dot.
    expect(text).toContain("A Прв · a@sobranie.mk");
    expect(text).toContain("B Втор · b@sobranie.mk");
    expect(text).not.toContain("A Прв · b@sobranie.mk");
  });
});
