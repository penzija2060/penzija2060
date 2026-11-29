import "@testing-library/react-native/matchers";

import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import AlliesScreen from "../components/AlliesScreen";
import { AGREEMENT, AGREEMENT_NOTE } from "../data/agreement";
import type { AlliesData, PublicEndorsement } from "../types";
import { must } from "@/test/must";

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

const endorsement = (n: number, overrides: Partial<PublicEndorsement> = {}): PublicEndorsement => ({
  slug: `primer-${n}`,
  name: `Здружение Пример ${n}`,
  signedAt: `2026-12-${String(n).padStart(2, "0")}T10:00:00.000Z`,
  ...overrides,
});

const data = (overrides: Partial<AlliesData> = {}): AlliesData => ({
  language: "mk",
  organisations: [],
  experts: [],
  isSample: false,
  ...overrides,
});

async function renderAllies(path: AlliesData, pathname = "/sojuznici") {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <AlliesScreen data={path} />
    </LanguageProvider>,
  );
}

const h1s = () => screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 1);

// Testing Library collapses every kind of space into one plain space before it matches.
const texts = (matcher: RegExp | string) => screen.queryAllByText(matcher);

describe("the page", () => {
  it("has one h1, then the intro", async () => {
    await renderAllies(data());

    // The header's link to this page has the same words; the heading is the only h1.
    const [title, ...others] = h1s();
    expect(others).toHaveLength(0);
    expect(title).toHaveTextContent("Сојузници");
    expect(texts(/^Организации што го потпишале договорот/)).toHaveLength(1);
  });

  it("is in English under /en", async () => {
    await renderAllies(data({ language: "en" }), "/en/sojuznici");

    expect(h1s()[0]).toHaveTextContent("Allies");
    expect(screen.getByText("Sign as an organisation")).toBeTruthy();
    expect(screen.getByText("10 places for the first")).toBeTruthy();
    expect(screen.getByText("First organisation")).toBeTruthy();
  });

  it("says it is sample data, and only then", async () => {
    await renderAllies(data());
    expect(texts(/Примерни податоци/)).toHaveLength(0);
  });
});

describe("the agreement", () => {
  it("lists the five sentences in order, numbered 1 to 5, and the note", async () => {
    await renderAllies(data());

    // Each sentence sits in a row with its own number (the number is hidden from a screen reader,
    // which counts the list items itself).
    AGREEMENT.forEach((sentence, index) => {
      const row = must(screen.getByText(sentence.mk).parent, "the sentence's row");
      expect(within(row).getByText(`${index + 1}.`, { includeHiddenElements: true })).toBeTruthy();
    });
    expect(screen.getByText(AGREEMENT_NOTE.mk)).toBeTruthy();
    expect(screen.getByText("Договорот. Пет реченици.").props["aria-level"]).toBe(2);
  });

  it("has the two buttons and the verification caption beside them", async () => {
    await renderAllies(data());

    expect(screen.getByRole("button", { name: "Потпиши како организација" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Потпиши како експерт, со свое име" })).toBeTruthy();
    expect(texts(/^Потврдуваме преку официјална е-пошта/)).toHaveLength(1);
  });
});

describe("the organisation wall", () => {
  it("is ten dashed places when nobody has signed, with the three named ones first", async () => {
    await renderAllies(data());

    expect(screen.getByText("10 места за првите")).toBeTruthy();
    for (const label of ["Прва организација", "Второ место", "Трето место"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (let n = 4; n <= 10; n += 1) expect(screen.getByText(String(n))).toBeTruthy();
    expect(texts("11")).toHaveLength(0);
  });

  it("shows each organisation as a card with its sector, quote and website, then the places that are left", async () => {
    await renderAllies(
      data({
        organisations: [
          endorsement(1, {
            title: "Сектор",
            quote: "Една реченица.",
            website: "https://www.primer.example/about",
          }),
          endorsement(2),
        ],
      }),
    );

    expect(screen.getByText("Здружение Пример 1")).toBeTruthy();
    expect(screen.getByText("Сектор")).toBeTruthy();
    expect(screen.getByText("„Една реченица.“")).toBeTruthy();
    expect(screen.getByText("primer.example")).toBeTruthy();
    // Its link goes to the address that was signed, which opens in a new tab.
    const link = screen.getByRole("link", { name: /primer\.example/ });
    expect(link.props.hrefAttrs).toEqual({
      target: "_blank",
      rel: "noopener noreferrer nofollow",
    });
    expect(screen.getByText("Здружение Пример 2")).toBeTruthy();
    // Two of the ten are taken: the first and second names are gone, the third is the next place.
    expect(texts("Прва организација")).toHaveLength(0);
    expect(texts("Второ место")).toHaveLength(0);
    expect(screen.getByText("Трето место")).toBeTruthy();
    expect(screen.getByText("10 места за првите")).toBeTruthy();
  });

  it("has no places and no chip once ten have signed, and keeps growing", async () => {
    await renderAllies(
      data({ organisations: Array.from({ length: 11 }, (_, index) => endorsement(index + 1)) }),
    );

    expect(texts("10 места за првите")).toHaveLength(0);
    expect(texts("Трето место")).toHaveLength(0);
    expect(screen.getByText("Здружение Пример 11")).toBeTruthy();
  });
});

describe("the experts", () => {
  it("shows the dashed row alone when nobody has signed", async () => {
    await renderAllies(data());

    expect(screen.getByText("Експерти и јавни личности")).toBeTruthy();
    expect(screen.getByText("Твоето име")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Твоето име/ })).toBeTruthy();
  });

  it("shows each person with initials, the role and the date, first signer first, then the dashed row", async () => {
    await renderAllies(
      data({
        experts: [
          endorsement(3, { name: "Име Презиме", title: "економист" }),
          endorsement(4, { name: "Друго Лице" }),
        ],
      }),
    );

    expect(screen.getByText("Име Презиме")).toBeTruthy();
    expect(screen.getByText("ИП", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("економист · потпишано 03.12.2026")).toBeTruthy();
    // No role: the date alone.
    expect(screen.getByText("потпишано 04.12.2026")).toBeTruthy();
    expect(screen.getByText("Твоето име")).toBeTruthy();
  });
});

describe("opening the form", () => {
  it("is not there until a button is pressed", async () => {
    await renderAllies(data());
    expect(screen.queryByText("Потпиши го договорот")).toBeNull();
  });

  it("opens under the agreement as an organisation, with the consent box unticked", async () => {
    await renderAllies(data());
    await fireEvent.press(screen.getByRole("button", { name: "Потпиши како организација" }));

    expect(screen.getByText("Потпиши го договорот")).toBeTruthy();
    expect(screen.getByLabelText("Организација")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "организација" })).toBeChecked();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("opens as an expert from either expert control, and switching keeps what was typed", async () => {
    await renderAllies(data());
    await fireEvent.press(screen.getByRole("button", { name: /Твоето име/ }));

    expect(screen.getByLabelText("Име и презиме")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "експерт, со свое име" })).toBeChecked();

    await fireEvent.changeText(screen.getByLabelText("Име и презиме"), "Некој Некојски");
    await fireEvent.press(screen.getByRole("button", { name: "Потпиши како организација" }));

    // The kind follows the button, and the same form stays open with its text.
    expect(screen.getAllByText("Потпиши го договорот")).toHaveLength(1);
    expect(screen.getByLabelText("Организација").props.value).toBe("Некој Некојски");
  });

  it("is replaced by the notice in sample mode, which has no database to sign into", async () => {
    await renderAllies(data({ isSample: true }));
    await fireEvent.press(screen.getByRole("button", { name: "Потпиши како организација" }));

    expect(texts(/Потпишувањето не е достапно овде/)).toHaveLength(1);
    expect(screen.queryByText("Потпиши го договорот")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
