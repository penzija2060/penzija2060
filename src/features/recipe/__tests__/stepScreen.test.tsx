import { act, render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { compare, DEFAULT_INPUTS } from "@/features/calculator/model";
import { useCalculatorStore } from "@/features/calculator/store";
import { formatNumber } from "@/i18n/format";
import { languages } from "@/i18n/languages";
import LanguageProvider from "@/i18n/provider";
import { sourceById } from "@/features/sources/data/sources";
import { persistStorage } from "@/lib/storage";
import { must } from "@/test/must";

import StepScreen from "../components/StepScreen";
import { STEPS, stepByNumber } from "../data/steps";
import { personalCost } from "../utils/cost";

// A link that keeps its address and its label, so the tests can read where the page leads.
jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useLocalSearchParams: jest.fn(),
    useGlobalSearchParams: jest.fn(() => ({})),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({
      children,
      href,
      "aria-label": label,
      "aria-current": current,
    }: {
      children: unknown;
      href: string;
      "aria-label"?: string;
      "aria-current"?: string;
    }) =>
      createElement(
        View,
        { role: "link", testID: href, "aria-label": label, "aria-current": current },
        children,
      ),
  };
});

const STORAGE_KEY = "calculator";
const visitor = { age: 40, salary: 50000 };
const link = { age: 45, salary: 90000 };

const settle = () => act(async () => undefined);

async function renderStep(
  n: number,
  pathname = "/recept/3",
  props: { inputs?: typeof link | null; fromUrl?: boolean } = {},
) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <StepScreen
        step={must(stepByNumber(n), `step ${n}`)}
        inputs={props.inputs ?? null}
        fromUrl={props.fromUrl ?? false}
        origin="https://site.test"
      />
    </LanguageProvider>,
  );
  await settle();
}

// What the cost card shows for these inputs and this step, formatted as the page formats it.
function costText(n: number, inputs: typeof link, language: "mk" | "en") {
  const cost = must(personalCost(must(stepByNumber(n)), compare(inputs)), "a cost");
  const number = formatNumber(cost, languages[language].separators);
  return language === "mk" ? `≈ ${number} ден.` : `≈ ${number} MKD`;
}

beforeEach(async () => {
  useCalculatorStore.setState({ inputs: null });
  await persistStorage?.removeItem(STORAGE_KEY);
});

describe.each([
  ["mk", "/recept/"],
  ["en", "/en/recept/"],
] as const)("every step page in %s", (language, prefix) => {
  it.each(STEPS.map((step) => step.n))("renders step %i with its title and rule", async (n) => {
    await renderStep(n, `${prefix}${n}`);
    const step = must(stepByNumber(n));

    const title = screen.getByText(step.title[language]);
    expect(title.props.role).toBe("heading");
    expect(title.props["aria-level"]).toBe(1);
    expect(screen.getByText(step.instead.rule[language])).toBeTruthy();
    expect(screen.getByText(step.why[language])).toBeTruthy();
    // Ten links in the step navigation, one per step, each to its own page in this language.
    const nav = screen.getAllByLabelText(language === "mk" ? /^Чекор \d+$/ : /^Step \d+$/);
    expect(nav.map((link) => link.props.testID)).toEqual(
      STEPS.map((other) => `${prefix}${other.n}`),
    );
  });
});

describe("the page as a reader's tool sees it", () => {
  it("has a named step navigation and an updated line", async () => {
    await renderStep(3);
    // A plain View is not an accessibility element to RNTL, so the nav is found by its label.
    expect(screen.getByLabelText("Чекори").props.role).toBe("navigation");
    const note = screen.getByRole("paragraph");
    expect(String(note.props.children)).toMatch(/^Ажурирано/);
  });
});

describe("the personal cost", () => {
  it("is shown for the steps the model has a cost for, with the defaults when nothing is stored", async () => {
    await renderStep(3);
    expect(screen.getByText(costText(3, DEFAULT_INPUTS, "mk"))).toBeTruthy();
    expect(
      screen.getByText(/^Пресметано за возраст од 30 години и бруто-плата од 72\.500 ден\./),
    ).toBeTruthy();
  });

  it("is left out for a step with no cost", async () => {
    await renderStep(1);
    expect(screen.queryByText("Колку те чини тебе, со твоите бројки од калкулаторот")).toBeNull();
    await renderStep(10);
    expect(screen.queryByText(/^≈/)).toBeNull();
  });

  it("uses the visitor's own numbers once they are loaded", async () => {
    await persistStorage?.setItem(STORAGE_KEY, { state: { inputs: visitor }, version: 1 });
    await renderStep(4, "/en/recept/4");
    expect(screen.getByText(costText(4, visitor, "en"))).toBeTruthy();
  });

  it("shows a shared link's numbers and leaves the visitor's stored ones alone", async () => {
    await persistStorage?.setItem(STORAGE_KEY, { state: { inputs: visitor }, version: 1 });
    await renderStep(3, "/recept/3", { inputs: link, fromUrl: true });
    expect(screen.getByText(costText(3, link, "mk"))).toBeTruthy();
    expect(useCalculatorStore.getState().inputs).toEqual(visitor);
  });
});

describe("the personal cost, when the visitor's numbers cost nothing", () => {
  it("keeps the card's room, hidden, so nothing below it moves", async () => {
    // No salary, no cost: but the server's HTML showed the card for the defaults.
    await persistStorage?.setItem(STORAGE_KEY, {
      state: { inputs: { age: 40, salary: 0 } },
      version: 1,
    });
    await renderStep(3);

    const served = costText(3, DEFAULT_INPUTS, "mk");
    expect(screen.queryByText(served)).toBeNull();
    expect(screen.getAllByText(served, { includeHiddenElements: true }).length).toBeGreaterThan(0);
  });

  it("shows no card at all when the server's own numbers cost nothing either", async () => {
    await renderStep(3, "/recept/3", { inputs: { age: 40, salary: 0 }, fromUrl: true });

    expect(screen.queryByText(/^≈/, { includeHiddenElements: true })).toBeNull();
  });
});

describe("the step navigation", () => {
  it("marks the page you are on, and only that link, as the current one", async () => {
    await renderStep(3, "/recept/3");
    const nav = screen.getAllByLabelText(/^Чекор \d+$/);

    expect(nav.filter((link) => link.props["aria-current"] === "page")).toHaveLength(1);
    expect(must(nav[2]).props["aria-current"]).toBe("page");
    expect(must(nav[2]).props["aria-label"]).toBe("Чекор 3");
  });
});

describe("the instead box", () => {
  it("says where the government's drafts stand, in words", async () => {
    await renderStep(1);
    expect(screen.getByText("Во нацртите на владата")).toBeTruthy();
    expect(screen.getByText("нема во нацртот")).toBeTruthy();
  });

  it("names a country by a word, never a flag", async () => {
    await renderStep(3);
    expect(screen.getByText("Чиле")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("the sources", () => {
  const title = (id: string) => must(sourceById(id), id).title.mk;

  it("lists a source of the facts once, by its full title, linking to the sources page", async () => {
    await renderStep(3);
    // `mapas-ar-2024` backs four of the five rows and is listed once.
    expect(screen.getAllByText(title("mapas-ar-2024"))).toHaveLength(1);
    expect(screen.getAllByTestId("/izvori#mapas-ar-2024")).toHaveLength(1);
  });

  it("says once when the sources of the table were checked, when they share the date", async () => {
    await renderStep(3);
    // The table's three sources share a date: one line. The box's four differ: a date each.
    expect(screen.getAllByText("Проверено 27.11.2026")).toHaveLength(1 + 3);
    expect(screen.getAllByText("Проверено 28.11.2026")).toHaveLength(1);
  });
});
