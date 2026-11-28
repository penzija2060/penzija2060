import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { sourceById } from "@/features/sources/data/sources";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import AssumptionsList from "../components/AssumptionsList";
import { PRESETS } from "../data/presets";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
}));

async function renderFull() {
  jest.mocked(usePathname).mockReturnValue("/en/presmetaj");
  await render(
    <LanguageProvider>
      <AssumptionsList full />
    </LanguageProvider>,
  );
}

test("the full list names each preset salary and the source it comes from", async () => {
  await renderFull();

  expect(screen.getByText("Presets")).toBeTruthy();
  for (const preset of PRESETS) {
    expect(screen.getByText(`${preset.label.en} MKD`)).toBeTruthy();
    for (const id of preset.sourceIds) {
      const source = must(sourceById(id), id);
      // Once under the preset, and again wherever an assumption cites the same source.
      expect(screen.getAllByText(source.title.en).length).toBeGreaterThan(0);
    }
  }
});

test("the example salary has no source and says so in its label", async () => {
  await renderFull();

  const example = must(
    PRESETS.find((preset) => preset.sourceIds.length === 0),
    "example preset",
  );
  expect(example.label.en).toContain("example");
  expect(screen.getByText(`${example.label.en} MKD`)).toBeTruthy();
});

test("the short list is a closed disclosure, not the page's own section", async () => {
  jest.mocked(usePathname).mockReturnValue("/en/presmetaj");
  await render(
    <LanguageProvider>
      <AssumptionsList />
    </LanguageProvider>,
  );
  expect(screen.queryByText("Presets")).toBeNull();
});
