import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import NotFoundScreen from "../NotFoundScreen";

// A link that keeps its address: around a child it hands the address to it (`asChild`), otherwise
// it is a view with the address as its test id.
jest.mock("expo-router", () => {
  const { cloneElement, createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href, asChild }: { children: unknown; href: string; asChild?: boolean }) =>
      asChild
        ? cloneElement(children, { href })
        : createElement(View, { role: "link", testID: href }, children),
  };
});

async function renderAt(pathname: string) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <NotFoundScreen />
    </LanguageProvider>,
  );
}

describe.each([
  {
    pathname: "/nepoznato",
    title: "Страницата не е пронајдена",
    lead: "Оваа адреса не постои. Рецептот има десет чекори, нумерирани од 1 до 10.",
    home: "Назад на почетната",
    href: "/",
    navigation: "Главна навигација",
    footer: /^Пензија 2060 е граѓанска иницијатива/,
  },
  {
    pathname: "/en/nepoznato",
    title: "Page not found",
    lead: "This address does not exist. The recipe has ten steps, numbered 1 to 10.",
    home: "Back to the home page",
    href: "/en",
    navigation: "Main navigation",
    footer: /^Пензија 2060 is a civic initiative/,
  },
])("NotFoundScreen at $pathname", ({ pathname, title, lead, home, href, navigation, footer }) => {
  it("has the title as its one h1, the lead under it and the way home in the same language", async () => {
    await renderAt(pathname);

    const h1 = screen
      .getAllByRole("heading")
      .filter((heading) => heading.props["aria-level"] === 1);
    expect(h1).toHaveLength(1);
    expect(h1[0]).toHaveTextContent(title);
    expect(screen.getByText(lead)).toBeTruthy();
    expect(screen.getByRole("button", { name: home }).props.href).toBe(href);
  });

  it("sits inside the page's header and footer", async () => {
    await renderAt(pathname);

    expect(screen.getByLabelText(navigation)).toBeTruthy();
    expect(screen.getByText(footer)).toBeTruthy();
  });
});
