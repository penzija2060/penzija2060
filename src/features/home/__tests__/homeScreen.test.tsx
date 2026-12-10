import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { toRoadmapItem } from "@/features/roadmap/utils/items";
import { sampleData } from "@/features/sample/sample.server";
import { must } from "@/test/must";
import LanguageProvider from "@/i18n/provider";

import HomeScreen from "../components/HomeScreen";
import type { HomeData } from "../types";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  useLocalSearchParams: jest.fn(),
  useGlobalSearchParams: jest.fn(() => ({})),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  Link: ({ children }: { children: unknown }) => children,
}));

const demands = sampleData.roadmap.filter((row) => row.kind === "demand").map(toRoadmapItem);

const data = (overrides: Partial<HomeData> = {}): HomeData => ({
  language: "mk",
  origin: "https://site.test",
  contactEmail: null,
  counts: { supporters: 0, lastNumber: 0, organisations: 0, mpsFor: 0, mpsTotal: 120 },
  demands,
  inputs: null,
  fromUrl: false,
  isSample: false,
  emailAvailable: true,
  emailSenderIsTest: false,
  ...overrides,
});

async function renderHome(pathname: string, home: HomeData) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <HomeScreen data={home} />
    </LanguageProvider>,
  );
}

// Testing Library collapses every kind of space (U+00A0 included) into one plain space before it
// matches, so the patterns below use `\s`.
const texts = (matcher: RegExp | string) => screen.queryAllByText(matcher);

describe("the home page before anything has started", () => {
  it("never shows a bare zero: the first hundred, ten open places, 0 of the 120 seats", async () => {
    await renderHome("/", data());

    // The data strip and the supporters tile both frame the count.
    expect(texts(/^0\sод првите 100$/)).toHaveLength(2);
    expect(texts(/^10\sместа$/)).toHaveLength(2);
    expect(texts(/^0\sод\s120$/)).toHaveLength(2);
    expect(
      texts("Ти би бил поддржувач #1. Без спам, без партија, без пензиско друштво."),
    ).toHaveLength(1);
  });

  it("points the trust line at the last number ever assigned, not at the count", async () => {
    await renderHome(
      "/",
      data({
        counts: { supporters: 1, lastNumber: 2, organisations: 0, mpsFor: 0, mpsTotal: 120 },
      }),
    );

    expect(texts(/#3\./)).toHaveLength(1);
    expect(texts(/Стани #3/)).toHaveLength(1);
  });
});

describe("the counts once they have started", () => {
  it("shows the plain count from 100, with the noun in the form the count takes", async () => {
    await renderHome(
      "/",
      data({
        counts: { supporters: 1241, lastNumber: 1300, organisations: 0, mpsFor: 0, mpsTotal: 120 },
      }),
    );

    expect(texts(/^1\.241/).length).toBeGreaterThanOrEqual(1);
    expect(texts(/ поддржувач$/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows approved organisations as a count with the right noun, in place of the open places", async () => {
    await renderHome(
      "/",
      data({
        counts: { supporters: 5, lastNumber: 5, organisations: 1, mpsFor: 7, mpsTotal: 120 },
      }),
    );

    expect(texts(/^1\sорганизација$/)).toHaveLength(2);
    expect(texts(/^10\sместа$/)).toHaveLength(0);
    expect(texts(/^7\sод\s120$/)).toHaveLength(2);
  });
});

describe("numbers and the words after them", () => {
  // The text pieces a Text node was given, with the elements between them left out.
  const pieces = (node: { props: { children?: unknown } }) =>
    [node.props.children].flat().filter((child): child is string => typeof child === "string");

  it("keeps the strip's count and its noun together with a no-break space", async () => {
    await renderHome(
      "/",
      data({
        counts: { supporters: 1247, lastNumber: 1247, organisations: 0, mpsFor: 0, mpsTotal: 120 },
      }),
    );

    const [strip] = texts(/^1\.247\sподдржувачи$/);
    expect(pieces(must(strip, "the strip's supporters text"))).toContain("\u00A0поддржувачи");
  });

  it("keeps a tile's figure and its unit together too", async () => {
    await renderHome("/", data());

    const unit = texts(/^места$/).find((node) => pieces(node).includes("\u00A0места"));
    expect(unit).toBeDefined();
  });
});

describe("the MPs count", () => {
  it("says it counts the MPs in favour, in the strip and in the tile", async () => {
    await renderHome("/", data());

    expect(texts(/пратеници се изјасниле за петте барања/)).toHaveLength(2);
  });

  it("says so in English", async () => {
    await renderHome("/en", data({ language: "en" }));

    expect(texts(/MPs on record in favour of the five demands/)).toHaveLength(2);
  });
});

describe("the sample caption", () => {
  it("is shown for sample data and for nothing else", async () => {
    await renderHome("/", data({ isSample: true }));
    expect(texts(/^Примерни податоци/)).toHaveLength(1);
  });

  it("is absent for real data", async () => {
    await renderHome("/", data());
    expect(texts(/^Примерни податоци/)).toHaveLength(0);
  });
});

describe("the ten steps", () => {
  it("shows nine taken and step 10, which has not been, each with a word on its chip", async () => {
    await renderHome("/", data());

    expect(texts("Направено")).toHaveLength(9);
    expect(texts("Уште не")).toHaveLength(1);
  });
});

describe("the demands", () => {
  it("gives every demand a status chip with a word in it", async () => {
    await renderHome("/", data());

    const total = ROADMAP_SEED.filter((item) => item.kind === "demand").length;
    const words = ["нема", "во нацрт", "делумно", "овде", "предлог"];
    const chips = words.flatMap((word) => texts(new RegExp(`^${word}$`)));
    expect(chips).toHaveLength(total);
  });
});

describe("English", () => {
  it("renders the same page in English under /en", async () => {
    await renderHome("/en", data({ language: "en" }));

    expect(texts("Your pension is being decided this winter.").length).toBeGreaterThanOrEqual(1);
    expect(texts(/^0\sof the first 100$/)).toHaveLength(2);
    expect(texts("Done")).toHaveLength(9);
    expect(texts("Not yet")).toHaveLength(1);
  });
});
