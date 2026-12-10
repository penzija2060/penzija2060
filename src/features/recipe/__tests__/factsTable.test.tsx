import { renderToStaticMarkup } from "react-dom/server";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import { extractText, hasOnLine } from "../../../../scripts/readable/extract";
import FactsTable from "../components/FactsTable";
import { stepByNumber } from "../data/steps";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(() => "/recept/3"),
  Link: ({ children }: { children: unknown }) => children,
}));

describe("FactsTable", () => {
  it("keeps every row's label and value on one line of the extracted text", () => {
    const step = must(stepByNumber(3));
    // Under jest-expo the host views are named View/Text, which React warns about when rendered to
    // markup; the text and its order are what this test reads (the built pages are read by
    // `pnpm readable`).
    const warn = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <FactsTable step={step} />
      </LanguageProvider>,
    );
    warn.mockRestore();
    const { text } = extractText(`<html><body><main>${html}</main></body></html>`, "http://x/");
    expect(step.facts.length).toBeGreaterThan(0);
    for (const fact of step.facts) {
      const label = fact.label.mk;
      const value = fact.value.mk;
      expect(hasOnLine(text, `${label}: ${value}`)).toBe(true);
    }
  });
});
