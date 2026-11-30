import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";
import { lightTheme } from "@/theme/theme";

import JoinForm from "../components/JoinForm";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
}));

const props = {
  nextNumber: 1248,
  emailAvailable: true,
  emailSenderIsTest: false,
  source: "/presmetaj",
};

const fetchMock = jest.fn();

async function renderForm(
  pathname = "/presmetaj",
  overrides: Partial<typeof props> & { viberUrl?: string; headingLevel?: 2 | 3 } = {},
) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <JoinForm {...props} {...overrides} />
    </LanguageProvider>,
  );
}

const answer = (status: number, body: unknown = {}) =>
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });

const join = async (address = "a@example.com") => {
  await fireEvent.changeText(screen.getByLabelText("Твојата е-пошта"), address);
  await fireEvent.press(screen.getByText("Приклучи се"));
};

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("the form", () => {
  it("shows the next number from the last one assigned, and the consent note", async () => {
    await renderForm();
    expect(screen.getByText(/Ти би бил поддржувач #1\.248/)).toBeTruthy();
    expect(screen.getByText(/Со приклучувањето се согласуваш/)).toBeTruthy();
    expect(screen.queryByText(/Преглед:/)).toBeNull();
    expect(screen.queryByText("Viber група")).toBeNull();
  });

  it("hints at the address in the muted ink, which passes AA on the white box (not the faint one)", async () => {
    await renderForm();
    expect(screen.getByLabelText("Твојата е-пошта").props.placeholderTextColor).toBe(
      lightTheme.colors.muted,
    );
  });

  it("is English under /en", async () => {
    await renderForm("/en/presmetaj");
    expect(screen.getByText(/You would be supporter #1,248/)).toBeTruthy();
    expect(screen.getByText("Join")).toBeTruthy();
  });

  it("shows the preview notice on a test sender, and the Viber link when it is set", async () => {
    await renderForm("/presmetaj", {
      emailSenderIsTest: true,
      viberUrl: "https://invite.viber.test/x",
    });
    expect(screen.getByText(/Преглед: пораките за потврда/)).toBeTruthy();
    expect(screen.getByText("Viber група")).toBeTruthy();
  });

  it("is replaced by the unavailable notice when email is not configured", async () => {
    await renderForm("/presmetaj", { emailAvailable: false });
    expect(screen.getByText(/Приклучувањето е привремено недостапно/)).toBeTruthy();
    expect(screen.queryByLabelText("Твојата е-пошта")).toBeNull();
    expect(screen.queryByText("Приклучи се")).toBeNull();
  });
});

describe("joining", () => {
  it("posts the address, language, source page and the empty honeypot, then asks to check the email", async () => {
    answer(200, { ok: true, message: "…" });
    await renderForm("/en/presmetaj");
    await fireEvent.changeText(screen.getByLabelText("Your email"), "a@example.com");
    await fireEvent.press(screen.getByText("Join"));

    await waitFor(() => expect(screen.getByText("Check your email")).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/pledge");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      email: "a@example.com",
      language: "en",
      source: "/presmetaj",
      website: "",
    });
    // The number is not shown before the confirmation.
    expect(screen.queryByText(/#1,248/)).toBeNull();
  });

  it("shows the same notice whatever the server did with the address", async () => {
    answer(200, { ok: true, message: "same" });
    await renderForm();
    await join();
    await waitFor(() => expect(screen.getByText("Провери ја е-поштата")).toBeTruthy());
    expect(screen.queryByLabelText("Твојата е-пошта")).toBeNull();
  });

  it("titles the notice one level under whatever holds the form, so headings never skip", async () => {
    answer(200, { ok: true, message: "same" });
    await renderForm("/presmetaj", { headingLevel: 3 });
    await join();
    const title = await screen.findByRole("heading", { name: "Провери ја е-поштата" });
    expect(title.props["aria-level"]).toBe(3);
  });

  it("titles the notice as an h2 when the form sits right under the page's h1", async () => {
    answer(200, { ok: true, message: "same" });
    await renderForm();
    await join();
    const title = await screen.findByRole("heading", { name: "Провери ја е-поштата" });
    expect(title.props["aria-level"]).toBe(2);
  });

  it("says when the address is not an email, and keeps the form", async () => {
    answer(400, { ok: false, problem: "email" });
    await renderForm();
    await join("nobody");
    await waitFor(() => expect(screen.getByText(/Ова не изгледа како адреса/)).toBeTruthy());
    expect(screen.getByLabelText("Твојата е-пошта")).toBeTruthy();
  });

  it("says when there were too many attempts", async () => {
    answer(429, { ok: false });
    await renderForm();
    await join();
    await waitFor(() => expect(screen.getByText("Премногу обиди. Обиди се подоцна.")).toBeTruthy());
  });

  it("says when the pledge could not be sent, for a server error and for no network", async () => {
    answer(502, { ok: false });
    await renderForm();
    await join();
    await waitFor(() =>
      expect(screen.getByText(/Приклучувањето не можеше да се испрати/)).toBeTruthy(),
    );

    fetchMock.mockRejectedValue(new Error("offline"));
    await fireEvent.press(screen.getByText("Приклучи се"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByText(/Приклучувањето не можеше да се испрати/)).toBeTruthy(),
    );
  });
});
