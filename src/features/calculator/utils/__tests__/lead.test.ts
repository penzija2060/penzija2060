import { ASSUMPTIONS } from "../../data/assumptions";
import { splitLead } from "../lead";

test("the lead is the clause up to the first colon", () => {
  expect(splitLead("Second-pillar contribution: 6% of gross pay (Article 120).")).toEqual({
    lead: "Second-pillar contribution:",
    rest: " 6% of gross pay (Article 120).",
  });
});

test("without an early colon the lead ends at the first comma, semicolon or bracket", () => {
  expect(
    splitLead("The calculation runs to age 64, the statutory age; women retire at 62."),
  ).toEqual({
    lead: "The calculation runs to age 64",
    rest: ", the statutory age; women retire at 62.",
  });
  expect(splitLead("The salary stays constant in real terms (conservative: none).").lead).toBe(
    "The salary stays constant in real terms",
  );
});

test("a text with nothing to split on has no lead", () => {
  expect(splitLead("Short.")).toEqual({ lead: "", rest: "Short." });
});

test("every assumption keeps its words and gets a lead in both languages", () => {
  for (const assumption of ASSUMPTIONS) {
    for (const text of [assumption.text.mk, assumption.text.en]) {
      const { lead, rest } = splitLead(text);
      expect(lead + rest).toBe(text);
      expect(lead.length).toBeGreaterThan(0);
    }
  }
});
