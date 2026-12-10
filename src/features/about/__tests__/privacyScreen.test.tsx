import "@testing-library/react-native/matchers";

import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import "@/bootstrap";
import { en } from "@/i18n/en";
import { formatDate } from "@/i18n/format";
import { mk } from "@/i18n/mk";
import LanguageProvider from "@/i18n/provider";
import { must } from "@/test/must";

import PrivacyScreen from "../components/PrivacyScreen";
import { UPDATED } from "../data/privacy";

// A link that keeps its address, so the tests can read where the page leads.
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

const trees = { mk, en };

async function renderPrivacy(pathname = "/privatnost") {
  jest.mocked(usePathname).mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <PrivacyScreen />
    </LanguageProvider>,
  );
}

// The address of the link a piece of text sits in (the mocked `Link` kept it as a test id).
const hrefAround = (node: { props: Record<string, unknown>; parent: unknown }): unknown => {
  let current = node as { props: Record<string, unknown>; parent: unknown } | null;
  while (current && typeof current.props.testID !== "string") {
    current = current.parent as typeof current;
  }
  return current?.props.testID;
};

const headings = (level: number) =>
  screen.getAllByRole("heading").filter((node) => node.props["aria-level"] === level);

describe("the privacy page", () => {
  it.each(["mk", "en"] as const)(
    "has one h1 and the sections in the order of the brief, endorsements after the supporter (%s)",
    async (language) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");
      const { privacy } = trees[language];

      expect(headings(1).map((node) => node.props.children)).toEqual([privacy.title]);
      expect(headings(2).map((node) => node.props.children)).toEqual([
        privacy.storedTitle,
        privacy.endorsementsTitle,
        privacy.whereTitle,
        privacy.rateLimitTitle,
        privacy.retentionTitle,
        privacy.deletionTitle,
        privacy.noTrackingTitle,
        privacy.mpsTitle,
        privacy.contactTitle,
      ]);
    },
  );

  it.each(["mk", "en"] as const)(
    "lists everything stored about a supporter, in order, then what is never stored (%s)",
    async (language) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");
      const { stored, storedNever } = trees[language].privacy;

      for (const key of [
        "email",
        "hmac",
        "consent",
        "language",
        "source",
        "timestamps",
        "number",
        "tokens",
      ] as const) {
        expect(screen.getByText(stored[key])).toBeTruthy();
      }
      expect(screen.getByText(storedNever)).toBeTruthy();
    },
  );

  it("says where the data lives and who receives an address, by name", async () => {
    await renderPrivacy();

    expect(screen.getByText(/Neon, во Франкфурт/)).toBeTruthy();
    expect(screen.getByText(/Resend/)).toBeTruthy();
    expect(screen.getByText(/Ништо друго не се повикува од нашиот сервер/)).toBeTruthy();
  });

  it("states the retention of every kind of row, and what deletion leaves", async () => {
    await renderPrivacy();
    const { retention } = mk.privacy;

    for (const key of ["pending", "confirmed", "deleted", "rateLimit", "review"] as const) {
      expect(screen.getByText(retention[key])).toBeTruthy();
    }
    expect(screen.getByText(/по 7 дена/)).toBeTruthy();
    // After deletion the retired number stays, and the page names what else stays with it.
    expect(retention.deleted).toMatch(/повлечениот број/);
    expect(retention.deleted).toMatch(/јазикот/);
  });

  it.each([
    ["mk", /хешот од линкот за потврда/],
    ["en", /a hash of the confirmation link/],
  ] as const)(
    "lists the hash of the confirmation link among what a deletion leaves (%s)",
    (language, pattern) => {
      expect(trees[language].privacy.retention.deleted).toMatch(pattern);
    },
  );

  it.each(["mk", "en"] as const)(
    "describes the path to deletion page by page, with the words on its link and button (%s)",
    async (language) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");
      const { privacy, join } = trees[language];
      const quoted = (label: string) => (language === "en" ? `“${label}”` : `„${label}“`);
      const { deletionText } = privacy;

      expect(screen.getByText(deletionText)).toBeTruthy();
      // The link at the foot of the page that shows the number comes first, then the one button
      // on the page it opens that deletes; each is named as the page words it.
      const link = deletionText.indexOf(quoted(join.unsubscribe.title));
      const button = deletionText.indexOf(quoted(join.unsubscribe.button));
      expect(link).toBeGreaterThan(-1);
      expect(button).toBeGreaterThan(link);
      expect(deletionText).toMatch(language === "en" ? /one button/ : /едно копче/);
    },
  );

  it("promises no analytics, no third-party scripts and self-hosted fonts", async () => {
    await renderPrivacy();

    expect(screen.getByText(/Без аналитика, без скрипти од трети страни/)).toBeTruthy();
    expect(screen.getByText(/Фонтовите се на нашиот домен/)).toBeTruthy();
  });

  it.each([
    [
      "mk",
      "/privatnost",
      /Калкулаторот ги памети твоите бројки во локалната меморија на прелистувачот, на твојот уред; таа копија никогаш не ни се испраќа/,
    ],
    [
      "en",
      "/en/privatnost",
      /The calculator remembers your numbers in your browser's local storage, on your device; that copy is never sent to us/,
    ],
  ] as const)(
    "says the calculator keeps the visitor's numbers in the browser, and that copy is never sent (%s)",
    async (_language, pathname, pattern) => {
      await renderPrivacy(pathname);

      expect(screen.getByText(pattern)).toBeTruthy();
    },
  );
});

describe("the organisations and experts who sign", () => {
  it.each(["mk", "en"] as const)(
    "lists what is stored about them and never publishes the email (%s)",
    async (language) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");
      const { endorsements, endorsementsPublic } = trees[language].privacy;

      for (const key of [
        "name",
        "role",
        "website",
        "quote",
        "contact",
        "consent",
        "review",
        "timestamps",
      ] as const) {
        expect(screen.getByText(endorsements[key])).toBeTruthy();
      }
      expect(screen.getByText(endorsementsPublic)).toBeTruthy();
      expect(endorsements.contact).toMatch(
        language === "en" ? /never published/ : /никогаш не се објавува/,
      );
    },
  );

  it.each(["mk", "en"] as const)(
    "states the three retention rules: 30 days, what is removed on rejection, removal on request (%s)",
    async (language) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");
      const rules = trees[language].privacy.endorsementsRetention;

      for (const rule of [rules.pending, rules.rejected, rules.approved]) {
        expect(screen.getByText(rule)).toBeTruthy();
      }
      expect(rules.pending).toMatch(/30/);
      expect(rules.approved).toMatch(
        language === "en" ? /asks for its removal by email/ : /преку е-пошта/,
      );
    },
  );

  it("says exactly what a rejection removes and what stays, and never claims that only the name stays (en)", async () => {
    await renderPrivacy("/en/privatnost");
    const { rejected } = en.privacy.endorsementsRetention;

    const [removed, kept] = rejected.split("What stays");
    for (const field of ["contact email", "title", "website", "quote"]) {
      expect(must(removed)).toContain(field);
    }
    for (const field of [
      "name",
      "kind",
      "reason",
      "who decided and when",
      "consent version",
      "dates",
    ]) {
      expect(must(kept)).toContain(field);
    }
    // The code nulls `verifiedHow` on a rejection, so the page must not say it is kept.
    expect(kept).not.toMatch(/how|checked/);
    expect(rejected).not.toMatch(/\bonly\b/);
  });

  it("says exactly what a rejection removes and what stays, and never claims that only the name stays (mk)", async () => {
    await renderPrivacy();
    const { rejected } = mk.privacy.endorsementsRetention;

    const [removed, kept] = rejected.split("Во дневникот");
    for (const field of ["е-поштата за контакт", "насловот", "веб-страницата", "цитатот"]) {
      expect(must(removed)).toContain(field);
    }
    for (const field of [
      "името",
      "видот",
      "причината",
      "кој одлучил и кога",
      "верзијата на согласноста",
      "датумите",
    ]) {
      expect(must(kept)).toContain(field);
    }
    // The code nulls `verifiedHow` on a rejection, so the page must not say it is kept.
    expect(kept).not.toMatch(/проверен|како/);
    expect(rejected).not.toMatch(/само/);
  });

  it.each([
    [
      "mk",
      /ги прикажува името, улогата, веб-страницата и цитатот, што е наведено; записот на експерт го прикажува и датумот/,
    ],
    [
      "en",
      /shows the name, the role, the website and the quote, whichever were given; an expert's entry also shows the date it was signed/,
    ],
  ] as const)(
    "says only an expert's entry shows the date it was signed, since an organisation's does not (%s)",
    async (language, pattern) => {
      await renderPrivacy(language === "en" ? "/en/privatnost" : "/privatnost");

      expect(screen.getByText(trees[language].privacy.endorsementsPublic)).toBeTruthy();
      expect(trees[language].privacy.endorsementsPublic).toMatch(pattern);
    },
  );

  it("comes right after the supporter section, before where the data lives", async () => {
    await renderPrivacy();
    const titles = headings(2).map((node) => node.props.children);
    expect(titles.indexOf(mk.privacy.endorsementsTitle)).toBe(
      titles.indexOf(mk.privacy.storedTitle) + 1,
    );
  });
});

describe("the rate limit", () => {
  it.each(["mk", "en"] as const)(
    "covers both forms, the join and the endorsement (%s)",
    (language) => {
      const text = trees[language].privacy.rateLimitText;
      expect(text).toMatch(
        language === "en" ? /two forms, joining and signing/ : /двата формулара/,
      );
    },
  );
});

describe("the MPs table", () => {
  it.each([
    ["mk", "/privatnost", "/pratenici"],
    ["en", "/en/privatnost", "/en/pratenici"],
  ] as const)(
    "says it is public information and links the MPs page (%s)",
    async (language, pathname, href) => {
      await renderPrivacy(pathname);
      const { privacy } = trees[language];

      expect(screen.getByText(privacy.mpsText)).toBeTruthy();
      expect(privacy.mpsText).toMatch(
        language === "en"
          ? /public information about elected officials/
          : /јавни информации за избрани функционери/,
      );
      expect(privacy.mpsText).toMatch(
        language === "en" ? /open-data portal/ : /порталот за отворени податоци/,
      );
      // The header's menu leads there too: the link is the one around the page's own words.
      expect(hrefAround(screen.getByText(privacy.mpsLink))).toBe(href);
    },
  );
});

describe("the last-updated line", () => {
  it.each([
    ["mk", "/privatnost"],
    ["en", "/en/privatnost"],
  ] as const)(
    "shows the date from the constant, in the language's date format (%s)",
    async (language, pathname) => {
      await renderPrivacy(pathname);

      expect(UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const line = trees[language].common.updated.replace(
        "{{date}}",
        formatDate(UPDATED, language),
      );
      expect(screen.getByText(line)).toBeTruthy();
    },
  );
});
