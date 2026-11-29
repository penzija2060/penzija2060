import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import SiteLink from "../components/SiteLink";

jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { testID: href }, children),
  };
});

async function renderLink(url: string) {
  jest.mocked(usePathname).mockReturnValue("/sojuznici");
  await render(
    <LanguageProvider>
      <SiteLink url={url} />
    </LanguageProvider>,
  );
}

describe("SiteLink", () => {
  it.each(["https://www.primer.example/about", "http://primer.example"])(
    "makes %s a link that opens in a new tab, shown as its host",
    async (url) => {
      await renderLink(url);

      expect(screen.getByRole("link", { name: /primer\.example/ })).toBeTruthy();
      expect(screen.getByTestId(url)).toBeTruthy();
    },
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "//evil.example/x",
    "primer.example",
  ])("shows %s as plain text and never hands it to the browser as a link", async (url) => {
    await renderLink(url);

    expect(screen.getByText(url)).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByTestId(url)).toBeNull();
  });
});
