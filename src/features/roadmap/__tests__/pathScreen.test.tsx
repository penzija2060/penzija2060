import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { sampleData } from "@/features/sample/sample.server";
import LanguageProvider from "@/i18n/provider";

import PathScreen from "../components/PathScreen";
import { LAW_NOTE, LAW_STEPS } from "../data/law";
import type { PathData } from "../types";
import { byLaneAndOrder, toRoadmapItem, withLiveProgress } from "../utils/items";

// A link that keeps its address, so the tests can read where the page leads.
jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useLocalSearchParams: jest.fn(),
    useGlobalSearchParams: jest.fn(() => ({})),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { role: "link", testID: href }, children),
  };
});

const items = sampleData.roadmap.map(toRoadmapItem).sort(byLaneAndOrder);

const data = (overrides: Partial<PathData> = {}): PathData => ({
  language: "mk",
  milestones: withLiveProgress(
    items.filter((item) => item.kind === "milestone"),
    { supporters: 1247, organisations: 0, mps: 0 },
  ),
  demands: items.filter((item) => item.kind === "demand"),
  updatedAt: "2026-11-28T09:30:00.000Z",
  isSample: false,
  join: { nextNumber: 1248, emailAvailable: true, emailSenderIsTest: false },
  ...overrides,
});

async function renderPath(pathname: string, path: PathData) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <PathScreen data={path} />
    </LanguageProvider>,
  );
}

// Testing Library collapses every kind of space (U+00A0 included) into one plain space before it
// matches, so the patterns below use `\s`.
const texts = (matcher: RegExp | string) => screen.queryAllByText(matcher);

// Where the link around a label leads (the mocked `Link` puts its address in `testID`).
const hrefOf = (label: string) => {
  let node = screen.getByText(label).parent;
  while (node && node.props.testID === undefined) node = node.parent;
  return node?.props.testID;
};

describe("the page", () => {
  it("has one h1 with the title, then the intro and the date of the last update", async () => {
    await renderPath("/patot", data());

    const title = screen.getByText("Патот. Што правиме, по ред, и каде сме.");
    expect(title.props.role).toBe("heading");
    expect(title.props["aria-level"]).toBe(1);
    expect(texts(/^Секој чекор има статус и датум/)).toHaveLength(1);
    expect(texts("Ажурирано 28.11.2026")).toHaveLength(1);
  });

  it("says the same in English, with the English words for the lanes and the date", async () => {
    await renderPath("/en/patot", data({ language: "en" }));

    expect(texts("The path. What we do, in order, and where we are.")).toHaveLength(1);
    expect(texts("Updated 28 November 2026")).toHaveLength(1);
    expect(texts("Now").length).toBeGreaterThanOrEqual(1);
    expect(texts("Later").length).toBeGreaterThanOrEqual(1);
  });

  it("claims no update date when there is none, and flags sample data", async () => {
    await renderPath("/patot", data({ updatedAt: null, isSample: true }));

    expect(texts(/^Ажурирано/)).toHaveLength(0);
    expect(texts(/^Примерни податоци/)).toHaveLength(1);
  });
});

describe("the milestones", () => {
  it("lists all ten with their titles, and a status chip only on the ones done or in progress", async () => {
    await renderPath("/patot", data());

    for (const item of data().milestones) {
      expect(texts(item.title.mk)).toHaveLength(1);
    }
    // The sample seed has two in progress (the first and the second), none done yet. "Next" and
    // "later" are implied by the lane and the place in it, so they carry no chip.
    expect(texts("во тек")).toHaveLength(2);
    expect(texts("направено")).toHaveLength(0);
    expect(texts("следно")).toHaveLength(0);
    expect(texts("подоцна")).toHaveLength(0);
  });

  it("gives a done milestone its chip too, and none to a next or a later one", async () => {
    const milestones = data().milestones.map((item) =>
      item.key === "milestone-3" ? { ...item, status: "done" } : item,
    );
    await renderPath("/en/patot", data({ language: "en", milestones }));

    expect(texts("done")).toHaveLength(1);
    expect(texts("in progress")).toHaveLength(2);
    expect(texts("next")).toHaveLength(0);
    expect(texts("later")).toHaveLength(0);
  });

  it("links the source of a milestone that has one, as the host it is on", async () => {
    await renderPath("/patot", data());

    // Milestones 3, 9 and 10 cite a source in the seed; the others have none.
    expect(hrefOf("ener.gov.mk")).toBe(
      "https://ener.gov.mk/Default.aspx?item=pub_regulation&subitem=view_reg_detail&itemid=124648",
    );
    expect(hrefOf("wipo.int")).toBe("https://www.wipo.int/wipolex/en/text/437774");
    expect(hrefOf("publikum.mk")).toBe(
      "https://www.publikum.mk/bran-na-penzioneri-od-vtoriot-penziski-stolb/",
    );
    expect(screen.getAllByRole("link", { name: /, се отвора во нов таб$/ })).toHaveLength(3);
  });

  it("shows no source line on a milestone without a source", async () => {
    const milestones = data().milestones.map((item) => {
      const copy = { ...item };
      delete copy.sourceUrl;
      return copy;
    });
    await renderPath("/patot", data({ milestones }));

    expect(texts("ener.gov.mk")).toHaveLength(0);
    expect(texts("wipo.int")).toHaveLength(0);
    expect(texts("publikum.mk")).toHaveLength(0);
  });

  it("labels the date of a milestone: 'од' in Macedonian", async () => {
    const milestones = data().milestones.map((item) =>
      item.key === "milestone-1" ? { ...item, status: "done", date: "2026-12-12" } : item,
    );
    await renderPath("/patot", data({ milestones }));

    expect(texts("од 12.12.2026")).toHaveLength(1);
    expect(texts("12.12.2026")).toHaveLength(0);
  });

  it("labels the date of a milestone: 'since' in English", async () => {
    const milestones = data().milestones.map((item) =>
      item.key === "milestone-1" ? { ...item, status: "done", date: "2026-12-12" } : item,
    );
    await renderPath("/en/patot", data({ language: "en", milestones }));

    expect(texts("since 12 December 2026")).toHaveLength(1);
    expect(texts("12 December 2026")).toHaveLength(0);
  });

  it("shows 'N of target' for the ones with a target, from day one, and a done one with a check", async () => {
    const milestones = data().milestones.map((item) =>
      item.key === "milestone-1" ? { ...item, status: "done", date: "2026-12-12" } : item,
    );
    await renderPath("/patot", data({ milestones }));

    expect(texts(/^1\.247\sод\s1\.000$/)).toHaveLength(1);
    expect(texts(/^0\sод\s10$/)).toHaveLength(1);
    expect(texts(/^0\sод\s61$/)).toHaveLength(1);
    expect(texts(/^0\sод\s10\.000$/)).toHaveLength(1);
    expect(texts("направено")).toHaveLength(1);
    // The date of the milestone, set by the reviewer, in dd.mm.yyyy, said to be the day it began.
    expect(texts("од 12.12.2026")).toHaveLength(1);
  });

  it("gives each bar its bounds and clamps the fill to the whole bar", async () => {
    await renderPath("/patot", data());

    const supporters = screen.getByLabelText("1.000 поддржувачи со број");
    expect(supporters.props.role).toBe("progressbar");
    expect(supporters.props["aria-valuemin"]).toBe(0);
    expect(supporters.props["aria-valuemax"]).toBe(1000);
    // 1.247 supporters of 1.000: the bar is full, not 125 percent.
    expect(supporters.props["aria-valuenow"]).toBe(1000);
  });
});

describe("the demands", () => {
  it("shows the eleven demands under their own heading, with a status chip each", async () => {
    await renderPath("/patot", data());

    const heading = screen.getByText("Барањата и каде е секое од нив");
    expect(heading.props["aria-level"]).toBe(2);
    expect(texts("во нацрт")).toHaveLength(3);
    expect(texts("делумно")).toHaveLength(1);
    expect(texts("овде")).toHaveLength(1);
    expect(texts("предлог")).toHaveLength(6);
  });
});

describe("how citizens propose a law", () => {
  it("shows the five steps with their article numbers and the legal basis under them", async () => {
    await renderPath("/patot", data());

    expect(texts("Како се предлага закон од граѓани")).toHaveLength(1);
    for (const step of LAW_STEPS) {
      expect(texts(step.articles.mk)).toHaveLength(1);
      expect(texts(step.title.mk)).toHaveLength(1);
    }
    expect(texts(LAW_NOTE.mk)).toHaveLength(1);
  });
});

describe("what you can do now", () => {
  it("links to the MPs, the recipe and the ENER draft, and embeds the join form", async () => {
    await renderPath("/patot", data());

    expect(hrefOf("Прашај го твојот пратеник")).toBe("/pratenici");
    expect(hrefOf("Подели еден чекор")).toBe("/recept");
    expect(hrefOf("Коментирај го нацртот на ЕНЕР")).toBe(
      "https://ener.gov.mk/Default.aspx?item=pub_regulation&subitem=view_reg_detail&itemid=124648",
    );
    expect(texts("Приклучи се, со број")).toHaveLength(1);
    expect(screen.getByLabelText("Твојата е-пошта")).toBeTruthy();
    expect(texts(/Ти би бил поддржувач #1\.248/)).toHaveLength(1);
  });

  it("keeps the links in the page's language", async () => {
    await renderPath("/en/patot", data({ language: "en" }));

    expect(hrefOf("Ask your MP")).toBe("/en/pratenici");
    expect(hrefOf("Share one step")).toBe("/en/recept");
    expect(hrefOf("Comment on the ENER draft")).toBe(
      "https://ener.gov.mk/Default.aspx?item=pub_regulation&subitem=view_reg_detail&itemid=124648",
    );
  });

  it("replaces the form with its notice when mail cannot be sent, as everywhere else", async () => {
    await renderPath(
      "/patot",
      data({ join: { nextNumber: 1248, emailAvailable: false, emailSenderIsTest: false } }),
    );

    expect(screen.queryByLabelText("Твојата е-пошта")).toBeNull();
  });
});
