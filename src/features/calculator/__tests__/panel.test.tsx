import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import type { ComponentProps } from "react";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { persistStorage } from "@/lib/storage";
import { must } from "@/test/must";

import CalculatorPanel from "../components/CalculatorPanel";
import { DEFAULT_INPUTS } from "../model";
import { useCalculatorStore } from "../store";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
}));

const STORAGE_KEY = "calculator";
const AGE = "Your age";
const SALARY = "Gross monthly salary";
const NOTICE = "This link carries its own inputs; your stored values are not applied.";

const visitor = { age: 30, salary: 50000 };
const link = { age: 45, salary: 90000 };

const seedStorage = (inputs: typeof visitor) =>
  persistStorage?.setItem(STORAGE_KEY, { state: { inputs }, version: 1 });
const storedInStorage = () => persistStorage?.getItem(STORAGE_KEY);
const shown = (label: string) => screen.getByLabelText(label).props.value;
// Lets the panel's effect finish loading the stored inputs.
const settle = () => act(async () => undefined);

async function renderPanel(props: Partial<ComponentProps<typeof CalculatorPanel>> = {}) {
  jest.mocked(usePathname).mockReturnValue("/en/presmetaj");
  await render(
    <LanguageProvider>
      <CalculatorPanel initial={DEFAULT_INPUTS} fromUrl={false} {...props} />
    </LanguageProvider>,
  );
  await settle();
}

beforeEach(async () => {
  useCalculatorStore.setState({ inputs: null });
  await persistStorage?.removeItem(STORAGE_KEY);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("a shared link", () => {
  it("is shown, and the visitor's stored inputs are left alone", async () => {
    await seedStorage(visitor);
    await renderPanel({ initial: link, fromUrl: true });

    expect(shown(AGE)).toBe("45");
    expect(shown(SALARY)).toBe("90,000");
    expect(useCalculatorStore.getState().inputs).toEqual(visitor);
    expect(await storedInStorage()).toEqual({ state: { inputs: visitor }, version: 1 });
  });

  it("gives way to the visitor's first change, which is the first thing written", async () => {
    await seedStorage(visitor);
    await renderPanel({ initial: link, fromUrl: true });

    await fireEvent.changeText(screen.getByLabelText(SALARY), "120000");

    expect(useCalculatorStore.getState().inputs).toEqual({ age: 45, salary: 120000 });
    expect(await storedInStorage()).toEqual({
      state: { inputs: { age: 45, salary: 120000 } },
      version: 1,
    });
    expect(shown(SALARY)).toBe("120000");
  });
});

describe("no link", () => {
  it("shows the inputs the visitor stored", async () => {
    await seedStorage(visitor);
    await renderPanel();

    expect(shown(AGE)).toBe("30");
    expect(shown(SALARY)).toBe("50,000");
  });

  it("shows the defaults and stores nothing for a visitor who has chosen nothing", async () => {
    await renderPanel();

    expect(shown(AGE)).toBe(String(DEFAULT_INPUTS.age));
    expect(shown(SALARY)).toBe("72,500");
    expect(useCalculatorStore.getState().inputs).toBeNull();
    expect(await storedInStorage()).toBeNull();
  });

  it("still works when storage cannot be read", async () => {
    useCalculatorStore.setState({ inputs: { age: 40, salary: 60000 } });
    jest
      .spyOn(useCalculatorStore.persist, "rehydrate")
      .mockRejectedValue(new Error("storage is blocked"));
    await renderPanel();

    expect(shown(AGE)).toBe("40");
    await fireEvent.changeText(screen.getByLabelText(AGE), "55");
    expect(useCalculatorStore.getState().inputs).toEqual({ age: 55, salary: 60000 });
  });
});

describe("the difference", () => {
  const AMOUNT = /^\+[\d,]+ MKD$/;

  it("keeps its room, hidden, when the visitor's numbers have no difference to show", async () => {
    await renderPanel();
    // What the server's HTML showed for the defaults.
    const served = must(screen.getByText(AMOUNT).children[0]);
    expect(typeof served).toBe("string");
    await screen.unmount();

    await seedStorage({ age: 40, salary: 0 });
    await renderPanel();
    expect(screen.queryByText(AMOUNT)).toBeNull();
    // Hidden, with the server's amount among the texts the box is laid out for.
    const hidden = screen.getAllByText(AMOUNT, { includeHiddenElements: true });
    expect(hidden.map((element) => element.children[0])).toContain(served);
  });

  it("shows no box when the server's own numbers have no difference either", async () => {
    await renderPanel({ initial: { age: 40, salary: 0 }, fromUrl: true });
    expect(screen.queryByText(AMOUNT, { includeHiddenElements: true })).toBeNull();
  });
});

describe("the page's own panel", () => {
  it("says a shared link does not replace stored values, until the visitor changes a number", async () => {
    await renderPanel({ initial: link, fromUrl: true, standalone: true });
    expect(screen.getByText(NOTICE)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(AGE), "50");
    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it("has no share row in the home page's panel", async () => {
    await renderPanel({ initial: link, fromUrl: true });
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});
