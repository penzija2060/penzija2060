import "@testing-library/react-native/matchers";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";
import LanguageProvider from "@/i18n/provider";
import { lightTheme } from "@/theme/theme";

import LoginScreen from "../components/LoginScreen";
import ReviewScreen from "../components/ReviewScreen";
import type { ReviewData } from "../types";
import { reloadPage } from "../utils/reload";
import { REVIEW_ERROR_CODES } from "../utils/rules";

// The page is loaded again after a change (a reload at an anchor in a browser): what the tests
// look at is that it was asked for, and where it lands.
jest.mock("../utils/reload", () => ({ reloadPage: jest.fn() }));

jest.mock("expo-router", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    usePathname: jest.fn(),
    useLocalSearchParams: jest.fn(),
    useGlobalSearchParams: jest.fn(() => ({})),
    useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
    Link: ({ children, href }: { children: unknown; href: string }) =>
      createElement(View, { role: "link", testID: href }, children),
  };
});

const fetchMock = jest.fn();

// What /api/review answers.
const answer = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue({ ok: status < 300, status, json: async () => body });

// The one request the screen sent, as the server would read it.
const sent = () => {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url, init, body: JSON.parse(String(init.body)) as Record<string, unknown> };
};

beforeEach(() => {
  fetchMock.mockReset();
  jest.mocked(reloadPage).mockClear();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.mocked(usePathname).mockReturnValue("/pregled");
});

async function renderInLanguage(node: React.ReactNode) {
  await render(<LanguageProvider>{node}</LanguageProvider>);
}

describe("LoginScreen", () => {
  it("is one h1 and two labelled fields, and the button waits for both", async () => {
    await renderInLanguage(<LoginScreen />);

    const headings = screen.getAllByRole("heading");
    expect(headings.filter((node) => node.props["aria-level"] === 1)).toHaveLength(1);
    expect(screen.getByLabelText("Е-пошта")).toBeTruthy();
    expect(screen.getByLabelText("Лозинка").props.secureTextEntry).toBe(true);
    expect(screen.getByRole("button", { name: "Најави се" })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText("Е-пошта"), "uredenik@example.test");
    expect(screen.getByRole("button", { name: "Најави се" })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText("Лозинка"), "taen-zbor");
    expect(screen.getByRole("button", { name: "Најави се" })).toBeEnabled();
  });

  it("hints in the muted ink, which passes AA on the white box (not the faint one)", async () => {
    await renderInLanguage(<LoginScreen />);

    expect(screen.getByLabelText("Е-пошта").props.placeholderTextColor).toBe(
      lightTheme.colors.muted,
    );
  });

  it("posts the login to /api/review from this origin, and shows one sentence when it is refused", async () => {
    answer(401, { ok: false, error: "login" });
    await renderInLanguage(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText("Е-пошта"), "uredenik@example.test");
    await fireEvent.changeText(screen.getByLabelText("Лозинка"), "taen-zbor");

    await fireEvent.press(screen.getByRole("button", { name: "Најави се" }));

    const { url, init, body } = sent();
    expect(url).toBe("/api/review");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("same-origin");
    expect(body).toEqual({
      action: "login",
      email: "uredenik@example.test",
      password: "taen-zbor",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.login);
  });

  it("loads the page again when the sign-in is accepted, so the server sees the new cookie", async () => {
    answer(200, { ok: true });
    await renderInLanguage(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText("Е-пошта"), "uredenik@example.test");
    await fireEvent.changeText(screen.getByLabelText("Лозинка"), "taen-zbor");

    await fireEvent.press(screen.getByRole("button", { name: "Најави се" }));

    await waitFor(() => expect(reloadPage).toHaveBeenCalledWith(undefined));
  });

  it("says the network failed when there is no answer, and never prints what the server said", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed: secret"));
    await renderInLanguage(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText("Е-пошта"), "a@b.test");
    await fireEvent.changeText(screen.getByLabelText("Лозинка"), "x");

    await fireEvent.press(screen.getByRole("button", { name: "Најави се" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.network);
    expect(screen.queryByText(/secret/)).toBeNull();
  });

  it("answers a body it does not know with the generic sentence, never with the server's words", async () => {
    answer(500, { ok: false, error: "select * from review_accounts" });
    await renderInLanguage(<LoginScreen />);
    await fireEvent.changeText(screen.getByLabelText("Е-пошта"), "a@b.test");
    await fireEvent.changeText(screen.getByLabelText("Лозинка"), "x");

    await fireEvent.press(screen.getByRole("button", { name: "Најави се" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.error);
    expect(screen.queryByText(/select/)).toBeNull();
  });
});

const review = (overrides: Partial<Extract<ReviewData, { state: "review" }>> = {}) =>
  ({
    state: "review",
    reviewer: { name: "Уредник Еден" },
    pending: [
      {
        id: 7,
        kind: "organisation",
        name: "Здружение Пример",
        title: "Здружение",
        website: "https://primer.example/",
        quote: "Една реченица.",
        contactEmail: "kontakt@example.test",
        signedAt: "2026-12-01T10:00:00.000Z",
      },
    ],
    roadmap: [
      {
        key: "milestone-1",
        kind: "milestone",
        lane: "now",
        order: 1,
        title: "Доказите на едно место",
        status: "current",
        progress: null,
        date: null,
        target: null,
        live: false,
      },
      {
        key: "milestone-2",
        kind: "milestone",
        lane: "now",
        order: 2,
        title: "1.000 поддржувачи со број",
        status: "current",
        progress: 0,
        date: null,
        target: 1000,
        live: true,
      },
      {
        key: "milestone-3",
        kind: "milestone",
        lane: "now",
        order: 3,
        title: "Коментар на нацрт-законот",
        status: "next",
        progress: 2,
        date: "2026-12-01",
        target: 5,
        live: false,
      },
      {
        key: "demand-1",
        kind: "demand",
        lane: "now",
        order: 1,
        title: "6% во закон",
        status: "none",
        progress: null,
        date: null,
        target: null,
        live: false,
      },
    ],
    mps: [
      {
        id: "mp-1",
        name: "Име Едно",
        party: "Група А",
        constituency: "ИЕ 1",
        email: null,
        position: "no_reply",
      },
      {
        id: "mp-2",
        name: "Име Две",
        party: "Група Б",
        constituency: "ИЕ 2",
        email: null,
        position: "for",
        date: "2026-12-02",
        sourceUrl: "https://primer.example/izjava",
      },
      {
        id: "mp-3",
        name: "Друго Лице",
        party: "Група А",
        constituency: "ИЕ 3",
        email: null,
        position: "no_reply",
      },
    ],
    counts: {
      confirmed: 1247,
      pending: 12,
      deleted: 3,
      organisations: 4,
      experts: 9,
      mpsFor: 1,
      mpsTotal: 120,
    },
    ...overrides,
  }) satisfies ReviewData;

const renderReview = (data = review()) => renderInLanguage(<ReviewScreen data={data} />);

describe("ReviewScreen", () => {
  it("names the account every entry will carry, and shows the counts with Macedonian separators", async () => {
    await renderReview();

    expect(screen.getByText(/Најава како Уредник Еден/)).toBeTruthy();
    expect(screen.getByText("1.247")).toBeTruthy();
    expect(screen.getByText("Потврдени поддржувачи")).toBeTruthy();
    expect(screen.getByText("1 од 120")).toBeTruthy();
    const h1 = screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === 1);
    expect(h1).toHaveLength(1);
  });

  it("signs out through the API", async () => {
    answer(200, { ok: true });
    await renderReview();

    await fireEvent.press(screen.getByRole("button", { name: "Одјави се" }));

    expect(sent().body).toEqual({ action: "logout" });
    await waitFor(() => expect(reloadPage).toHaveBeenCalledWith(undefined));
  });
});

describe("pending endorsements", () => {
  it("shows what the reviewer checks: name, kind, site, quote, the contact address and the date", async () => {
    await renderReview();

    expect(screen.getByText("Здружение Пример")).toBeTruthy();
    expect(screen.getByText("Организација")).toBeTruthy();
    expect(screen.getByText("Една реченица.")).toBeTruthy();
    expect(screen.getByText("Контакт: kontakt@example.test")).toBeTruthy();
    expect(screen.getByText("Потпишано 01.12.2026")).toBeTruthy();
    expect(screen.getByText("primer.example")).toBeTruthy();
  });

  it("says plainly that nothing waits", async () => {
    await renderReview(review({ pending: [] }));
    expect(screen.getByText("Ништо не чека.")).toBeTruthy();
  });

  it("approves only with a way it was verified, and sends that text", async () => {
    answer(200, { ok: true });
    await renderReview();
    expect(screen.getByRole("button", { name: "Одобри" })).toBeDisabled();

    await fireEvent.changeText(
      screen.getByLabelText("Како е потврдено"),
      "официјална е-пошта 2026-12-03",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Одобри" }));

    expect(sent().body).toEqual({
      action: "decideEndorsement",
      id: 7,
      decision: "approved",
      verifiedHow: "официјална е-пошта 2026-12-03",
    });
    await waitFor(() => expect(reloadPage).toHaveBeenCalledWith("pending"));
  });

  it("tells the reviewer how to verify: an address on the organisation's own site, never the form's", async () => {
    await renderReview();
    expect(screen.getByText(mk.review.endorsements.verifiedHowHelp)).toBeTruthy();
    expect(mk.review.endorsements.verifiedHowHelp).toMatch(/сајтот на самата организација/);
    expect(en.review.endorsements.verifiedHowHelp).toMatch(/own site/);
  });

  it("rejects only with a reason from the list, and sends it", async () => {
    answer(200, { ok: true });
    await renderReview();
    expect(screen.getByRole("button", { name: "Одбиј" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("radio", { name: mk.allies.rejectReasons.duplicate }));
    await fireEvent.press(screen.getByRole("button", { name: "Одбиј" }));

    expect(sent().body).toEqual({
      action: "decideEndorsement",
      id: 7,
      decision: "rejected",
      reason: "duplicate",
    });
  });

  it("shows the sentence for the rule that was broken, and does not load the page again", async () => {
    answer(400, { ok: false, error: "already_decided" });
    await renderReview();
    await fireEvent.changeText(screen.getByLabelText("Како е потврдено"), "јавна изјава");

    await fireEvent.press(screen.getByRole("button", { name: "Одобри" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.already_decided);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("sends the visitor to the sign-in when the session has ended", async () => {
    answer(401, { ok: false, error: "session" });
    await renderReview();
    await fireEvent.changeText(screen.getByLabelText("Како е потврдено"), "јавна изјава");

    await fireEvent.press(screen.getByRole("button", { name: "Одобри" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.session);
    expect(reloadPage).toHaveBeenCalledWith();
  });
});

describe("the roadmap editor", () => {
  const row = (key: string) => within(screen.getByTestId(`roadmap-${key}`));

  it("offers a milestone the statuses of a milestone and a demand those of a demand", async () => {
    await renderReview();

    const milestone = row("milestone-1").getAllByRole("radio");
    // "current" is third on the scale later, next, current, done.
    expect(milestone.map((node) => node.props.accessibilityState?.checked)).toEqual([
      false,
      false,
      true,
      false,
    ]);
    expect(milestone).toHaveLength(4);

    expect(row("demand-1").getAllByRole("radio")).toHaveLength(5);
  });

  it("does not ask for a number the site counts itself, and says so", async () => {
    await renderReview();

    expect(screen.getByText(mk.review.roadmap.liveProgress)).toBeTruthy();
    // One progress box: milestone 3's, towards 5.
    expect(screen.getAllByLabelText(/Напредок кон/)).toHaveLength(1);
    expect(row("milestone-3").getByLabelText("Напредок кон 5")).toBeTruthy();
    expect(row("milestone-2").queryByLabelText(/Напредок кон/)).toBeNull();
  });

  it("keeps Save off until something changed, then sends the status, progress and date of a milestone", async () => {
    answer(200, { ok: true });
    await renderReview();
    expect(row("milestone-3").getByRole("button", { name: "Зачувај" })).toBeDisabled();

    await fireEvent.press(row("milestone-3").getByRole("radio", { name: "во тек" }));
    await fireEvent.changeText(row("milestone-3").getByLabelText("Напредок кон 5"), "3");
    expect(row("milestone-3").getByRole("button", { name: "Зачувај" })).toBeEnabled();
    await fireEvent.press(row("milestone-3").getByRole("button", { name: "Зачувај" }));

    expect(sent().body).toEqual({
      action: "setRoadmap",
      key: "milestone-3",
      status: "current",
      progress: 3,
      date: "2026-12-01",
    });
    // The page lands on the card that was saved.
    await waitFor(() => expect(reloadPage).toHaveBeenCalledWith("roadmap-milestone-3"));
  });

  it("sends a demand's status alone, and clears a date that was emptied", async () => {
    answer(200, { ok: true });
    await renderReview();
    await fireEvent.press(row("demand-1").getByRole("radio", { name: "делумно" }));
    await fireEvent.press(row("demand-1").getByRole("button", { name: "Зачувај" }));
    expect(sent().body).toEqual({ action: "setRoadmap", key: "demand-1", status: "partial" });

    fetchMock.mockClear();
    await fireEvent.changeText(row("milestone-3").getByLabelText("Датум (гггг-мм-дд)"), "");
    await fireEvent.press(row("milestone-3").getByRole("button", { name: "Зачувај" }));
    expect(sent().body).toMatchObject({ key: "milestone-3", date: null, progress: 2 });
  });

  it("will not send a date that is not one, nor a progress that is not a number", async () => {
    await renderReview();

    await fireEvent.changeText(
      row("milestone-3").getByLabelText("Датум (гггг-мм-дд)"),
      "3.12.2026",
    );
    await fireEvent.press(row("milestone-3").getByRole("button", { name: "Зачувај" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.date_invalid);

    await fireEvent.changeText(
      row("milestone-3").getByLabelText("Датум (гггг-мм-дд)"),
      "2026-12-01",
    );
    await fireEvent.changeText(row("milestone-3").getByLabelText("Напредок кон 5"), "три");
    await fireEvent.press(row("milestone-3").getByRole("button", { name: "Зачувај" }));
    expect(await screen.findByText(mk.review.errors.progress_invalid)).toBeTruthy();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("MP positions", () => {
  const search = (text: string) =>
    fireEvent.changeText(screen.getByLabelText("Барај по име"), text);

  it("finds a member by part of the name, in either case, and says when nobody matches", async () => {
    await renderReview();

    await search("ИМЕ ДВЕ");
    expect(screen.getByText("Име Две")).toBeTruthy();
    expect(screen.queryByText("Име Едно")).toBeNull();

    await search("нема таков");
    expect(screen.getByText(mk.review.mps.none)).toBeTruthy();
  });

  it("needs a source for every position except no reply, before anything is sent", async () => {
    await renderReview();
    await search("Име Едно");
    await fireEvent.press(screen.getByRole("button", { name: /Име Едно/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "за" }));
    await fireEvent.changeText(
      screen.getAllByLabelText("Датум (гггг-мм-дд)").at(-1) as never,
      "2026-12-03",
    );

    await fireEvent.press(screen.getByRole("button", { name: "Запиши став" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mk.review.errors.source_required);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a position with its date, source and note, and the member's id", async () => {
    answer(200, { ok: true });
    await renderReview();
    await search("Име Едно");
    await fireEvent.press(screen.getByRole("button", { name: /Име Едно/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "против" }));
    await fireEvent.changeText(
      screen.getAllByLabelText("Датум (гггг-мм-дд)").at(-1) as never,
      "2026-12-03",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Извор (веб-адреса)"),
      " https://primer.example/izjava-1 ",
    );
    await fireEvent.changeText(screen.getByLabelText("Белешка (не е јавна)"), "на седница");

    await fireEvent.press(screen.getByRole("button", { name: "Запиши став" }));

    expect(sent().body).toEqual({
      action: "setMpPosition",
      mpId: "mp-1",
      position: "against",
      date: "2026-12-03",
      sourceUrl: "https://primer.example/izjava-1",
      note: "на седница",
    });
    await waitFor(() => expect(reloadPage).toHaveBeenCalledWith("mps"));
  });

  it("records the letter for the members without an answer only, and says how many", async () => {
    answer(200, { ok: true, recorded: 2 });
    await renderReview();

    await fireEvent.changeText(
      screen.getByLabelText("Писмото е испратено до сите на"),
      "2026-12-04",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Запиши го писмото" }));

    expect(sent().body).toEqual({
      action: "recordLetter",
      mpIds: ["mp-1", "mp-3"],
      date: "2026-12-04",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Писмото е запишано за 2 пратеници.",
    );
  });
});

describe("every sentence the page can show", () => {
  it("exists in both languages for every code the API answers with, and for a lost connection", () => {
    for (const code of [...REVIEW_ERROR_CODES, "network"] as const) {
      expect(mk.review.errors[code]).toEqual(expect.any(String));
      expect(en.review.errors[code]).toEqual(expect.any(String));
    }
    expect(Object.keys(mk.review.errors).sort()).toEqual(Object.keys(en.review.errors).sort());
    expect(Object.keys(mk.review.errors)).toHaveLength(REVIEW_ERROR_CODES.length + 1);
  });
});
