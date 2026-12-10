import { workedExamples } from "@/features/calculator/data/examples";
import { sourceById } from "@/features/sources/data/sources";
import { formatNumberIn } from "@/i18n/format";
import { languageCodes } from "@/i18n/languages";
import { must } from "@/test/must";

import { FAQ, faqAnswer, UPDATED } from "../data/faq";

// The questions spec 5.2 names; the page may hold more.
const NAMED = [
  "vtor-stolb",
  "clen-120",
  "rokovi",
  "kolku-gubam",
  "pet-baranja",
  "koj-stoi",
  "sto-da-napravam",
  "koj-fond",
  "vlezna-provizija",
  "za-ili-protiv",
];

// A sentence ends at a full stop, an exclamation or a question mark followed by a space or the end.
const sentences = (text: string) =>
  text
    .split(/[.!?](?:\s|$)/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

describe("the FAQ", () => {
  it("has 12 to 16 entries", () => {
    expect(FAQ.length).toBeGreaterThanOrEqual(12);
    expect(FAQ.length).toBeLessThanOrEqual(16);
  });

  it("has unique ids that work as an address's anchor", () => {
    const ids = FAQ.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it("holds the ten questions the spec names", () => {
    const ids = new Set(FAQ.map((entry) => entry.id));
    for (const id of NAMED) expect(ids).toContain(id);
  });

  it("cites at least one source per answer, every one in the registry", () => {
    for (const entry of FAQ) {
      expect(entry.sourceIds.length).toBeGreaterThan(0);
      for (const id of entry.sourceIds)
        expect([entry.id, sourceById(id)?.id]).toEqual([entry.id, id]);
    }
  });

  it.each(languageCodes)(
    "answers in two to five sentences in %s, every placeholder filled",
    (language) => {
      for (const entry of FAQ) {
        const answer = faqAnswer(entry, language);
        const count = sentences(answer).length;
        expect([entry.id, count >= 2 && count <= 5]).toEqual([entry.id, true]);
        expect(answer).not.toContain("{{");
        expect(answer).not.toContain("}}");
        expect(entry.question[language]).toMatch(/\?$/);
      }
    },
  );

  it("never calls the country Северна or North", () => {
    for (const entry of FAQ) {
      for (const language of languageCodes) {
        const text = `${entry.question[language]} ${faqAnswer(entry, language)}`;
        expect(text).not.toMatch(/Северна|North/);
      }
    }
  });

  it("quotes a worked example in 'kolku-gubam', computed, in each language's numbers", () => {
    const entry = must(FAQ.find((e) => e.id === "kolku-gubam"));
    const row = must(workedExamples()[0]);
    // The figures are computed when the answer is composed, never written into the data.
    const raw = `${entry.answer.mk} ${entry.answer.en}`;
    expect(raw).not.toContain(formatNumberIn(row.comparison.difference, "mk"));
    expect(raw).not.toContain(formatNumberIn(row.comparison.difference, "en"));

    expect(faqAnswer(entry, "mk")).toContain(formatNumberIn(row.comparison.difference, "mk"));
    expect(faqAnswer(entry, "mk")).toContain(formatNumberIn(row.comparison.today, "mk"));
    expect(faqAnswer(entry, "mk")).toContain(formatNumberIn(row.preset.salary, "mk"));
    expect(faqAnswer(entry, "en")).toContain(formatNumberIn(row.comparison.difference, "en"));
    expect(faqAnswer(entry, "en")).toContain(formatNumberIn(row.preset.salary, "en"));
  });

  it("returns every other answer as written", () => {
    for (const entry of FAQ.filter((e) => e.id !== "kolku-gubam")) {
      for (const language of languageCodes) {
        expect(faqAnswer(entry, language)).toBe(entry.answer[language]);
      }
    }
  });

  it("is dated", () => {
    expect(UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
