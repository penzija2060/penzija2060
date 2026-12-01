import "@testing-library/react-native/matchers";

import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { useState } from "react";
import { usePathname } from "expo-router";

import "@/bootstrap";
import LanguageProvider from "@/i18n/provider";

import { AGREEMENT_CONSENT, AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import SignForm from "../components/SignForm";
import type { EndorsementKind } from "../types";

jest.mock("expo-router", () => ({
  usePathname: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
}));

const fetchMock = jest.fn();

// The form is controlled by the page for its kind; this stands in for the page.
function Host({
  initial,
  unavailable = false,
}: {
  initial: EndorsementKind;
  unavailable?: boolean;
}) {
  const [kind, setKind] = useState(initial);
  return <SignForm kind={kind} onKindChange={setKind} unavailable={unavailable} />;
}

async function renderForm(
  pathname = "/sojuznici",
  props: { initial?: EndorsementKind; unavailable?: boolean } = {},
) {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <Host initial={props.initial ?? "organisation"} unavailable={props.unavailable} />
    </LanguageProvider>,
  );
}

const answer = (status: number, body: unknown = {}) =>
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });

const fill = async (name = "Здружение Пример", email = " Contact@Example.test ") => {
  await fireEvent.changeText(screen.getByLabelText("Организација"), name);
  await fireEvent.changeText(screen.getByLabelText("Е-пошта за контакт"), email);
};
const tick = () => fireEvent.press(screen.getByRole("checkbox"));
const submit = () => fireEvent.press(screen.getByRole("button", { name: "Потпиши" }));

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("the consent box", () => {
  it("is never ticked for the visitor, and carries the agreement's sentence in the page's language", async () => {
    await renderForm();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByText(AGREEMENT_CONSENT.mk)).toBeTruthy();
  });

  it("is in English under /en", async () => {
    await renderForm("/en/sojuznici");
    expect(screen.getByText(AGREEMENT_CONSENT.en)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign" })).toBeTruthy();
  });

  it("keeps the button disabled, and the form unsent, until it is ticked", async () => {
    await renderForm();
    await fill();

    expect(screen.getByRole("button", { name: "Потпиши" })).toBeDisabled();
    expect(screen.getByText("Копчето работи кога ќе го означиш полето.")).toBeTruthy();
    await submit();
    expect(fetchMock).not.toHaveBeenCalled();

    await tick();
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("button", { name: "Потпиши" })).toBeEnabled();
    expect(screen.queryByText("Копчето работи кога ќе го означиш полето.")).toBeNull();

    // Unticking takes it back.
    await tick();
    expect(screen.getByRole("button", { name: "Потпиши" })).toBeDisabled();
  });
});

describe("submitting", () => {
  it("posts the normalised answers, the consent version, the language and the empty honeypot", async () => {
    answer(200, { ok: true });
    await renderForm();
    await fill();
    await fireEvent.changeText(screen.getByLabelText("Сектор"), " Здружение ");
    await fireEvent.changeText(screen.getByLabelText("Веб-страница"), "https://primer.example");
    await fireEvent.changeText(
      screen.getByLabelText("Реченица за објавување (по избор)"),
      "Една реченица.",
    );
    await tick();
    await submit();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/endorse");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "content-type": "application/json", "x-penzija-2060": "1" });
    expect(JSON.parse(init.body)).toEqual({
      kind: "organisation",
      name: "Здружение Пример",
      title: "Здружение",
      website: "https://primer.example/",
      quote: "Една реченица.",
      contactEmail: "contact@example.test",
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      language: "mk",
      website_confirm: "",
    });
  });

  it("posts a person as a person, in English", async () => {
    answer(200, { ok: true });
    await renderForm("/en/sojuznici", { initial: "person" });
    await fireEvent.changeText(screen.getByLabelText("Full name"), "Some Person");
    await fireEvent.changeText(screen.getByLabelText("Contact email"), "p@example.test");
    await tick();
    await fireEvent.press(screen.getByRole("button", { name: "Sign" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      kind: "person",
      name: "Some Person",
      language: "en",
    });
  });

  it("thanks the signer, empties the form and wants the box ticked again", async () => {
    answer(200, { ok: true });
    await renderForm();
    await fill();
    await tick();
    await submit();

    await waitFor(() =>
      expect(screen.getAllByText(/^Благодариме\. Ќе го провериме потписот/).length).toBeGreaterThan(
        0,
      ),
    );
    expect(screen.getByLabelText("Организација").props.value).toBe("");
    expect(screen.getByLabelText("Е-пошта за контакт").props.value).toBe("");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Потпиши" })).toBeDisabled();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it.each([
    ["A", "a@example.test", "Внеси име од 2 до 120 знаци."],
    ["Здружение Пример", "nobody", "Внеси важечка е-пошта."],
  ])("names a mistake at once, without asking the server: %j %j", async (name, email, message) => {
    await renderForm();
    await fill(name, email);
    await tick();
    await submit();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").props.children).toBe(message);
  });

  it.each([
    [400, { ok: false, error: "allies.form.websiteInvalid" }, /^Внеси цела веб-адреса/],
    [429, { ok: false, error: "allies.form.rateLimited" }, /^Премногу потписи/],
    [400, { ok: false, error: "made up" }, /^Не можеше да се испрати/],
    [500, { ok: false, error: "allies.form.error" }, /^Не можеше да се испрати/],
    [502, "not json", /^Не можеше да се испрати/],
  ])(
    "shows the server's refusal %# as its message, never its words",
    async (status, body, shown) => {
      fetchMock.mockResolvedValue({
        ok: false,
        status,
        json: async () => {
          if (typeof body === "string") throw new Error("not json");
          return body;
        },
      });
      await renderForm();
      await fill();
      await tick();
      await submit();

      await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
      expect(screen.getByRole("alert").props.children).toMatch(shown);
      // The answers stay, to be corrected.
      expect(screen.getByLabelText("Организација").props.value).toBe("Здружение Пример");
    },
  );

  it("says so when there is no network", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    await renderForm();
    await fill();
    await tick();
    await submit();

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getByRole("alert").props.children).toMatch(/^Не можеше да се испрати/);
  });
});

describe("the notice", () => {
  it("replaces the form in sample mode", async () => {
    await renderForm("/sojuznici", { unavailable: true });

    expect(screen.getByText(/Потпишувањето не е достапно овде/)).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByLabelText("Организација")).toBeNull();
  });
});
