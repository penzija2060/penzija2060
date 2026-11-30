import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams, usePathname } from "expo-router";
import { Platform } from "react-native";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import ConfirmScreen from "../components/ConfirmScreen";
import UnsubscribeScreen from "../components/UnsubscribeScreen";
import WelcomeScreen from "../components/WelcomeScreen";
import { downloadNumberCard } from "../utils/numberCard";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  useLocalSearchParams: jest.fn(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  Link: ({ children }: { children: unknown }) => children,
}));

// The drawing itself needs a browser's canvas and fonts; it is checked there, not here.
jest.mock("../utils/numberCard", () => ({ downloadNumberCard: jest.fn() }));

const TOKEN = "ab".repeat(32);
const form = { nextNumber: 1248, emailAvailable: true, emailSenderIsTest: false };
const fetchMock = jest.fn();
const replace = jest.fn();

const at = (pathname: string, params: Record<string, string> = {}) => {
  jest.mocked(usePathname).mockReturnValue(pathname);
  jest.mocked(useLocalSearchParams).mockReturnValue(params);
};
const inLanguage = (node: React.ReactNode) => <LanguageProvider>{node}</LanguageProvider>;
const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.replaceProperty(Platform, "OS", "web");
  Object.defineProperty(globalThis, "window", {
    value: { location: { replace } },
    configurable: true,
  });
  // What LanguageProvider sets on the web.
  Object.defineProperty(globalThis, "document", {
    value: { documentElement: { lang: "" } },
    configurable: true,
  });
});
afterEach(() => {
  jest.restoreAllMocks();
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "document");
});

describe("ConfirmScreen", () => {
  it("shows one button and confirms nothing until it is pressed", async () => {
    at("/potvrdi", { t: TOKEN });
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    expect(screen.getByText("Потврди го приклучувањето")).toBeTruthy();
    expect(screen.getByText("Потврди")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts the token and follows the redirect to the welcome page", async () => {
    at("/en/potvrdi", { t: TOKEN });
    answer({ ok: true, redirect: `/en/dobredojde?m=${"cd".repeat(32)}` });
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    await fireEvent.press(screen.getByText("Confirm"));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(`/en/dobredojde?m=${"cd".repeat(32)}`),
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/potvrdi");
    expect(JSON.parse(init.body)).toEqual({ t: TOKEN });
  });

  it("never follows a redirect to another site", async () => {
    at("/potvrdi", { t: TOKEN });
    answer({ ok: true, redirect: "//evil.test/" });
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    await fireEvent.press(screen.getByText("Потврди"));
    await waitFor(() => expect(screen.getByText(/Овој линк не важи/)).toBeTruthy());
    expect(replace).not.toHaveBeenCalled();
  });

  it("explains an expired link and offers the join form", async () => {
    at("/potvrdi", { t: TOKEN });
    answer({ ok: false, reason: "expired" });
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    await fireEvent.press(screen.getByText("Потврди"));
    await waitFor(() => expect(screen.getByText(/Овој линк истече/)).toBeTruthy());
    expect(screen.getByLabelText("Твојата е-пошта")).toBeTruthy();
    expect(screen.queryByText("Потврди")).toBeNull();
  });

  it("has no button when the address carries no token", async () => {
    at("/potvrdi");
    await render(inLanguage(<ConfirmScreen tokenPresent={false} form={form} />));
    expect(screen.getByText(/Овој линк не важи/)).toBeTruthy();
    expect(screen.queryByText("Потврди")).toBeNull();
  });

  it("says it could not be sent, not that the link is invalid, when the server fails", async () => {
    at("/potvrdi", { t: TOKEN });
    answer({ ok: false, problem: "error" }, 500);
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    await fireEvent.press(screen.getByText("Потврди"));
    await waitFor(() =>
      expect(screen.getByText(/Приклучувањето не можеше да се испрати/)).toBeTruthy(),
    );
    expect(screen.queryByText(/Овој линк не важи/)).toBeNull();
    expect(screen.getByText("Потврди")).toBeTruthy();
  });

  it("lets the visitor try again after a network error", async () => {
    at("/potvrdi", { t: TOKEN });
    fetchMock.mockRejectedValue(new Error("offline"));
    await render(inLanguage(<ConfirmScreen tokenPresent form={form} />));
    await fireEvent.press(screen.getByText("Потврди"));
    await waitFor(() =>
      expect(screen.getByText(/Приклучувањето не можеше да се испрати/)).toBeTruthy(),
    );
    expect(screen.getByText("Потврди")).toBeTruthy();
  });
});

describe("WelcomeScreen", () => {
  it("shows the number and the next steps", async () => {
    at("/dobredojde", { m: TOKEN });
    await render(
      inLanguage(<WelcomeScreen number={1248} viberUrl="https://invite.viber.test/x" />),
    );
    // The big number is decorative for assistive technology: the heading says it in words.
    expect(screen.getByText("#1.248", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Ти си поддржувач број 1.248.")).toBeTruthy();
    expect(screen.getByText("Следни чекори")).toBeTruthy();
    for (const step of [
      "Прашај го твојот пратеник",
      "Подели го твојот број",
      "Влези во Viber групата",
      "Провери во кој фонд си",
    ]) {
      expect(screen.getByText(step)).toBeTruthy();
    }
    expect(
      screen.getByText("Слика со „#1.248 · Пензија 2060“ за Instagram и Facebook."),
    ).toBeTruthy();
  });

  it.each([
    [1248, { xs: 72, md: 96 }],
    [10_000, { xs: 56, md: 96 }],
    [123_456, { xs: 48, md: 96 }],
  ])(
    "sets #%d in the size its digits allow, with the line height and spacing to match",
    async (supporterNumber, sizes) => {
      at("/dobredojde", { m: TOKEN });
      await render(inLanguage(<WelcomeScreen number={supporterNumber} />));

      // The number's style, as the page applies it: the component's, then the screen's.
      const style: Record<string, unknown> = Object.assign(
        {},
        ...(screen.getByText(/^#/, { includeHiddenElements: true }).props.style as object[]),
      );
      expect(style.fontSize).toEqual(sizes);
      expect(style.lineHeight).toEqual(sizes);
      expect(style.letterSpacing).toEqual({
        xs: -0.02 * sizes.xs,
        md: -0.02 * sizes.md,
      });
    },
  );

  it("saves the number card for the number and the language of the page", async () => {
    jest.mocked(downloadNumberCard).mockResolvedValue(undefined);
    at("/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={1248} />));
    expect(downloadNumberCard).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Преземи ја сликата"));
    expect(downloadNumberCard).toHaveBeenCalledWith(1248, "mk");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("saves the English card under /en", async () => {
    jest.mocked(downloadNumberCard).mockResolvedValue(undefined);
    at("/en/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={1248} />));
    await fireEvent.press(screen.getByText("Download the image"));
    expect(downloadNumberCard).toHaveBeenCalledWith(1248, "en");
  });

  it("says so when the card cannot be drawn", async () => {
    jest.mocked(downloadNumberCard).mockRejectedValue(new Error("no canvas"));
    at("/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={1248} />));
    await fireEvent.press(screen.getByText("Преземи ја сликата"));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getByText("Нешто не е во ред. Обиди се повторно.")).toBeTruthy();
  });

  it("leaves out the Viber step until a community link is configured", async () => {
    at("/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={7} />));
    expect(screen.queryByText("Влези во Viber групата")).toBeNull();
    expect(screen.getByText("Ти си поддржувач број 7.")).toBeTruthy();
  });

  it("is English under /en", async () => {
    at("/en/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={1248} />));
    expect(screen.getByText("You are supporter number 1,248.")).toBeTruthy();
    expect(screen.getByText("Delete my pledge")).toBeTruthy();
  });

  it("says the link is not valid for an unknown or deleted pledge, and shows no number", async () => {
    at("/dobredojde", { m: TOKEN });
    await render(inLanguage(<WelcomeScreen number={null} />));
    expect(screen.getByText(/Овој линк не важи/)).toBeTruthy();
    expect(screen.queryByText(/#\d/)).toBeNull();
  });
});

describe("UnsubscribeScreen", () => {
  it("explains where the link is when there is no token, and shows no button", async () => {
    at("/odjavi");
    await render(inLanguage(<UnsubscribeScreen state="none" />));
    expect(screen.getByText(/Линкот во е-поштата за потврда води овде/)).toBeTruthy();
    expect(screen.getByText(/Непотврдено приклучување истекува само по 7 дена/)).toBeTruthy();
    expect(screen.queryByText("Избриши")).toBeNull();
  });

  it("deletes only when the button is pressed, then says it is deleted", async () => {
    at("/odjavi", { m: TOKEN });
    answer({ ok: true });
    await render(inLanguage(<UnsubscribeScreen state="ready" />));
    expect(fetchMock).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Избриши"));
    await waitFor(() => expect(screen.getByText(/Приклучувањето е избришано/)).toBeTruthy());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/odjavi");
    expect(JSON.parse(init.body)).toEqual({ m: TOKEN });
    expect(screen.queryByText("Избриши")).toBeNull();
  });

  it("says the link is not valid when the token does not work, with no button", async () => {
    at("/odjavi", { m: TOKEN });
    await render(inLanguage(<UnsubscribeScreen state="invalid" />));
    expect(screen.getByText(/Овој линк не важи/)).toBeTruthy();
    expect(screen.queryByText("Избриши")).toBeNull();
  });

  it("reports a pledge that was already deleted by someone pressing twice", async () => {
    at("/odjavi", { m: TOKEN });
    answer({ ok: false, reason: "invalid" });
    await render(inLanguage(<UnsubscribeScreen state="ready" />));
    await fireEvent.press(screen.getByText("Избриши"));
    await waitFor(() => expect(screen.getByText(/Овој линк не важи/)).toBeTruthy());
  });
});
