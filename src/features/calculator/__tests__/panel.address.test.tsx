import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import type { ComponentProps } from "react";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import CalculatorPanel from "../components/CalculatorPanel";
import { useCalculatorStore } from "../store";
import { createAddressWriter } from "../utils/address";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
}));
// The writer itself is covered in address.test.ts; here only how the panel uses it.
jest.mock("../utils/address", () => {
  const writer = { write: jest.fn(), flush: jest.fn() };
  return { createAddressWriter: jest.fn(() => writer) };
});

const link = { age: 45, salary: 90000 };

async function renderPanel(props: Partial<ComponentProps<typeof CalculatorPanel>>) {
  jest.mocked(usePathname).mockReturnValue("/en/presmetaj");
  await render(
    <LanguageProvider>
      <CalculatorPanel initial={link} fromUrl {...props} />
    </LanguageProvider>,
  );
  await act(async () => undefined);
}

const writer = () => createAddressWriter();

beforeEach(() => {
  useCalculatorStore.setState({ inputs: null });
  jest.mocked(writer().write).mockClear();
  jest.mocked(writer().flush).mockClear();
});

it("on the calculator's own page every change goes to the address writer", async () => {
  await renderPanel({ standalone: true });

  await fireEvent.changeText(screen.getByLabelText("Gross monthly salary"), "120000");

  expect(writer().write).toHaveBeenLastCalledWith({ age: 45, salary: 120000 });
});

it("in the home page's panel the address is left alone", async () => {
  await renderPanel({ standalone: false });

  await fireEvent.changeText(screen.getByLabelText("Gross monthly salary"), "120000");

  expect(writer().write).not.toHaveBeenCalled();
});

it("a pending address update is flushed when the panel goes away", async () => {
  await renderPanel({ standalone: true });
  expect(writer().flush).not.toHaveBeenCalled();

  await screen.unmount();

  expect(writer().flush).toHaveBeenCalledTimes(1);
});
