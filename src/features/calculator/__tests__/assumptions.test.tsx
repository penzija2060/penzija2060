import { render, screen, within } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { sourceById } from "@/features/sources/data/sources";
import { en } from "@/i18n/en";
import { formatDate } from "@/i18n/format";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import AssumptionsList from "../components/AssumptionsList";
import { ASSUMPTIONS } from "../data/assumptions";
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

const CHECKED = (iso: string) => en.common.checkedOn.replace("{{date}}", formatDate(iso));

// The presets are one entry of the list, headed by their label: query inside that entry only, so
// a source that an assumption above also cites cannot satisfy the assertions.
function presetsBlock() {
  return within(must(screen.getByText("Presets").parent, "presets block"));
}

test("the full list names each preset salary and, under it, the source and the date it was checked", async () => {
  await renderFull();
  const block = presetsBlock();

  for (const preset of PRESETS) {
    expect(block.getByText(`${preset.label.en}\u00a0MKD`)).toBeTruthy();
  }
  const cited = PRESETS.flatMap((preset) => preset.sourceIds).map((id) => must(sourceById(id), id));
  expect(cited.length).toBeGreaterThan(0);
  for (const source of cited) {
    // Exactly once in this block, whatever the assumptions above cite.
    expect(block.getByText(source.title.en)).toBeTruthy();
    const expected = cited.filter(
      (other) => CHECKED(other.checkedOn) === CHECKED(source.checkedOn),
    );
    expect(block.getAllByText(CHECKED(source.checkedOn))).toHaveLength(expected.length);
  }
});

test("the example salary has no source and says so in its label", async () => {
  await renderFull();
  const block = presetsBlock();

  const example = must(
    PRESETS.find((preset) => preset.sourceIds.length === 0),
    "example preset",
  );
  expect(example.label.en).toContain("example");
  expect(block.getByText(`${example.label.en}\u00a0MKD`)).toBeTruthy();
});

test("the short list shows the assumptions without their sources or the presets", async () => {
  jest.mocked(usePathname).mockReturnValue("/en/presmetaj");
  await render(
    <LanguageProvider>
      <AssumptionsList />
    </LanguageProvider>,
  );

  // Away from the web there is no <details>, so the entries are on show.
  for (const assumption of ASSUMPTIONS) {
    expect(screen.getByText(assumption.text.en)).toBeTruthy();
  }
  expect(screen.queryByText("Presets")).toBeNull();
  expect(screen.queryByText(/^Checked /)).toBeNull();
});
