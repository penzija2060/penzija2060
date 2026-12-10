import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import Text from "@/components/ui/Text";
import LanguageProvider from "@/i18n/provider";

import Page from "../Page";

jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { role: "link", testID: href }, children),
  };
});

type Node = { props?: Record<string, unknown>; children?: (Node | string)[] };
const nodes = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [node, ...(node.children ?? []).flatMap((child) => nodes(child))];

describe("Page", () => {
  it("wraps the header, the column and the footer in banner, main and contentinfo, in that order", async () => {
    jest.mocked(usePathname).mockReturnValue("/");
    await render(
      <LanguageProvider>
        <Page>
          <Text>x</Text>
        </Page>
      </LanguageProvider>,
    );
    const roles = nodes(screen.toJSON() as unknown as Node)
      .map((node) => node.props?.role)
      .filter((role) => role === "banner" || role === "main" || role === "contentinfo");
    expect(roles).toEqual(["banner", "main", "contentinfo"]);
  });
});
