import { fireEvent, render, screen } from "@testing-library/react-native";
import { usePathname, useRouter } from "expo-router";
import { Platform } from "react-native";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import LanguageToggle from "../LanguageToggle";

const replace = jest.fn();
jest.mock("expo-router", () => ({ usePathname: jest.fn(), useRouter: jest.fn() }));

// Jest renders the native build, where there is no address bar. The toggle reads the browser's
// location when pressed, so the platform and `window.location` are the browser's for the press.
async function pressOn(
  pathname: string,
  suffix: { search?: string; hash?: string },
  label: string,
) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  jest.mocked(useRouter).mockReturnValue({ replace } as unknown as ReturnType<typeof useRouter>);
  await render(
    <LanguageProvider>
      <LanguageToggle />
    </LanguageProvider>,
  );
  jest.replaceProperty(Platform, "OS", "web");
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { search: "", hash: "", ...suffix },
  });
  await fireEvent.press(screen.getByRole("button", { name: label }));
}

afterEach(() => {
  jest.restoreAllMocks();
  replace.mockClear();
  Reflect.deleteProperty(window, "location");
});

// Each pair is one page in both languages; the toggle has to lead from either side to the other,
// and back, with the query and the hash as the address bar has them.
const pairs = [
  ["/presmetaj", "?vozrast=40&plata=50000", "#rezultat", "/en/presmetaj"],
  ["/za-nas", "", "#greska", "/en/za-nas"],
  ["/recept/3", "", "", "/en/recept/3"],
  ["/pratenici", "?partija=%D0%92%D0%9B%D0%95%D0%9D", "", "/en/pratenici"],
  ["/", "", "", "/en"],
] as const;

describe("LanguageToggle", () => {
  it.each(pairs)(
    "%s goes to its English twin and keeps the query and hash",
    async (mk, search, hash, en) => {
      await pressOn(mk, { search, hash }, "EN");
      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith(`${en}${search}${hash}`);
    },
  );

  it.each(pairs)(
    "%s comes back from its English twin with the query and hash",
    async (mk, search, hash, en) => {
      await pressOn(en, { search, hash }, "МК");
      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith(`${mk}${search}${hash}`);
    },
  );

  it.each([
    ["/presmetaj", "МК"],
    ["/en/presmetaj", "EN"],
  ])("%s does nothing when its own language is pressed", async (pathname, label) => {
    await pressOn(pathname, { search: "?vozrast=40", hash: "#rezultat" }, label);
    expect(replace).not.toHaveBeenCalled();
  });
});
