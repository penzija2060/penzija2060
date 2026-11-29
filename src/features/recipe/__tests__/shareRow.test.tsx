import { render, screen } from "@testing-library/react-native";
import { I18nextProvider } from "react-i18next";
import { Platform } from "react-native";

import "@/bootstrap";
import i18n from "@/i18n";
import type { Language } from "@/i18n/languages";
import { must } from "@/test/must";

import ShareRow from "../components/ShareRow";
import { stepByNumber } from "../data/steps";

// `useLanguage` lives beside the router-aware provider, so the router is stubbed.
jest.mock("expo-router", () => ({ usePathname: jest.fn() }));

type Node = { type: string; props?: Record<string, unknown>; children?: (Node | string)[] | null };

const anchors = (node: Node | string | null): Node[] =>
  node === null || typeof node === "string"
    ? []
    : [
        ...(node.type === "a" ? [node] : []),
        ...(node.children ?? []).flatMap((child) => anchors(child)),
      ];

// Rendered on its own, without the page's language provider, which reaches for `document`.
async function renderRow(language: Language) {
  await render(
    <I18nextProvider i18n={i18n.cloneInstance({ lng: language, initAsync: false })}>
      <ShareRow step={must(stepByNumber(3), "step 3")} />
    </I18nextProvider>,
  );
}

// The card and its download are plain `img` and `a` elements, which only the web renders. The test
// environment's `window` has no `location`, which the web build always has.
beforeEach(() => {
  jest.replaceProperty(Platform, "OS", "web");
  Object.defineProperty(window, "location", {
    value: { origin: "http://localhost" },
    configurable: true,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  Reflect.deleteProperty(window, "location");
});

describe("the share row", () => {
  it.each([
    ["mk", "/share/step-3.png", "Преземи ја сликата"],
    ["en", "/share/step-3-en.png", "Download the image"],
  ] as const)(
    "offers one download of the card in %s, named for no platform",
    async (language, file, text) => {
      await renderRow(language);

      const links = anchors(screen.toJSON() as unknown as Node).filter(
        (anchor) => anchor.props?.download !== undefined,
      );
      expect(links.map((anchor) => anchor.props?.href)).toEqual([file]);
      expect(screen.getAllByText(text)).toHaveLength(1);
      expect(screen.queryByText(/Instagram|Facebook/)).toBeNull();
    },
  );

  it("shows the card with a description, and a button that copies the link", async () => {
    await renderRow("mk");

    expect(screen.getByText("Копирај линк")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Копирај линк" })).toBeTruthy();
  });
});
