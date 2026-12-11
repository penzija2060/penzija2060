import { GET as llmsFull } from "@/app/llms-full.txt+api";
import { GET as llms } from "@/app/llms.txt+api";
import type { AnyDb } from "@/db/atomic.server";
import { STEPS } from "@/features/recipe/data/steps";
import { languageCodes } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";
import { SITEMAP_PATHS } from "@/lib/sitemap";
import { must } from "@/test/must";
import { seedMp } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { llmsFullTxt, llmsTxt } from "../llms.server";
import { markdownHref } from "../negotiate";

const ORIGIN = "https://site.test";

// `mock` in the name lets the factory read it.
let mockUnavailable = false;
jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => {
    if (mockUnavailable) {
      const { StatusError: Status } =
        jest.requireActual<typeof import("expo-server")>("expo-server");
      throw new Status(503);
    }
    throw new Error("no database in this test");
  },
}));

let db: AnyDb;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});

const occurrences = (text: string, part: string) => text.split(part).length - 1;

describe("llmsTxt", () => {
  const text = llmsTxt(ORIGIN);

  it("lists every public page once per language, with its Markdown address", () => {
    for (const path of SITEMAP_PATHS) {
      for (const language of languageCodes) {
        const address = `${ORIGIN}${markdownHref(localizedHref(path, language))}`;
        expect(occurrences(text, `](${address})`)).toBe(1);
      }
    }
  });

  it("points at llms-full.txt and has the headings", () => {
    expect(text).toContain(`${ORIGIN}/llms-full.txt`);
    expect(text).toMatch(/^# Пензија 2060$/m);
    expect(text).toContain("## Страници");
    expect(text).toContain("## Pages");
    expect(text).toContain("## Full");
  });

  it("marks the English half once, before its description and after the Macedonian pages", () => {
    expect(occurrences(text, "<!-- en -->")).toBe(1);
    const [before = "", after = ""] = text.split("<!-- en -->");
    expect(before).toContain("## Страници");
    expect(before).not.toContain("## Pages");
    expect(after.trimStart().startsWith("> ")).toBe(true);
    expect(after).toContain("## Pages");
  });

  it("has no trailing-slash doubling when the origin has one", () => {
    expect(llmsTxt(`${ORIGIN}/`)).toBe(text);
  });
});

describe("llmsFullTxt", () => {
  it("holds every page of both languages, separated by rules", async () => {
    const mp = await seedMp(db);
    const text = await llmsFullTxt(ORIGIN, db);
    const step = must(STEPS.find((s) => s.n === 3));
    expect(text).toContain(`# ${step.title.mk}`);
    expect(text).toContain(`# ${step.title.en}`);
    expect(text).toContain(mp.name);
    expect(occurrences(text, "\n\n---\n\n")).toBe(2 * SITEMAP_PATHS.length - 1);
  });
});

describe("the routes", () => {
  const request = new Request(`${ORIGIN}/llms.txt`);

  it("serves llms.txt as plain text, cached", async () => {
    const response = llms(request);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("public, s-maxage=3600");
  });

  it("answers 503 for llms-full.txt without a database, and llms.txt still answers", async () => {
    mockUnavailable = true;
    const previous = process.env.NODE_ENV;
    Object.assign(process.env, { NODE_ENV: "production", DATABASE_URL: "" });
    try {
      expect((await llmsFull(new Request(`${ORIGIN}/llms-full.txt`))).status).toBe(503);
      expect(llms(request).status).toBe(200);
    } finally {
      Object.assign(process.env, { NODE_ENV: previous });
      mockUnavailable = false;
    }
  });
});
