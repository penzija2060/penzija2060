import { render, screen, within } from "@testing-library/react-native";
import { renderToStaticMarkup } from "react-dom/server";

import "@/bootstrap";
import { formatNumberIn } from "@/i18n/format";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import { extractText, hasOnLine } from "../../../../scripts/readable/extract";
import WorkedExamples from "../components/WorkedExamples";
import { workedExamples } from "../data/examples";
import { compare } from "../model";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(() => "/presmetaj"),
  Link: ({ children }: { children: unknown }) => children,
}));

describe("workedExamples", () => {
  it("returns four rows, each equal to compare() of its inputs", () => {
    const rows = workedExamples();
    expect(rows).toHaveLength(4);
    for (const { age, preset, comparison } of rows) {
      expect(comparison).toEqual(compare({ age, salary: preset.salary }));
    }
  });
});

describe("WorkedExamples", () => {
  it("lists the four cases with Macedonian grouping and each difference", async () => {
    await render(
      <LanguageProvider>
        <WorkedExamples />
      </LanguageProvider>,
    );
    for (const { age, preset, comparison } of workedExamples()) {
      const label = screen.getByText(new RegExp(`^${age} години`));
      const row = must(must(label.parent).parent, "row");
      expect(row.props.role).toBe("listitem");
      expect(must(row.parent, "list").props.role).toBe("list");
      const item = within(row);
      expect(item.getByText(new RegExp(formatNumberIn(preset.salary, "mk")))).toBeTruthy();
      expect(item.getByText(new RegExp(formatNumberIn(comparison.difference, "mk")))).toBeTruthy();
    }
  });

  it("keeps age, salary, today, blueprint and difference on one line", () => {
    const warn = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <WorkedExamples />
      </LanguageProvider>,
    );
    warn.mockRestore();
    const { text } = extractText(`<html><body><main>${html}</main></body></html>`, "http://x/");
    const f = (n: number) => formatNumberIn(n, "mk");
    for (const { age, preset, comparison } of workedExamples()) {
      expect(
        hasOnLine(
          text,
          String(age),
          f(preset.salary),
          f(comparison.today),
          f(comparison.blueprint),
          f(comparison.difference),
        ),
      ).toBe(true);
    }
  });
});
