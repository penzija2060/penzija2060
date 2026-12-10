import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import UpdatedLine from "../UpdatedLine";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));

test.each([
  ["/", "Ажурирано 10.12.2026."],
  ["/en", "Updated 10 December 2026."],
] as const)("shows the latest date in the language of the page (%s)", async (pathname, line) => {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <UpdatedLine dates={["2026-12-06", "2026-12-10"]} />
    </LanguageProvider>,
  );
  expect(screen.getByText(line)).toBeTruthy();
  expect(screen.getByRole("paragraph")).toBeTruthy();
});
