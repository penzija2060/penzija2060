import { parseConfirmResponse, pledgeOutcomeMessage, type PledgeOutcome } from "../utils/state";

const OUTCOMES: PledgeOutcome[] = ["created", "resent", "already_confirmed"];

test("every outcome gets the same message, so the form never reveals whether an address is known", () => {
  expect(pledgeOutcomeMessage("already_confirmed", "mk")).toBe(
    pledgeOutcomeMessage("created", "mk"),
  );
  for (const language of ["mk", "en"] as const) {
    const messages = new Set(OUTCOMES.map((outcome) => pledgeOutcomeMessage(outcome, language)));
    expect(messages.size).toBe(1);
  }
});

test("the message is in the requested language and says to check the email", () => {
  expect(pledgeOutcomeMessage("created", "mk")).not.toBe(pledgeOutcomeMessage("created", "en"));
  expect(pledgeOutcomeMessage("created", "en")).not.toBe("");
});

describe("parseConfirmResponse", () => {
  test("follows a redirect that stays on this site", () => {
    expect(parseConfirmResponse({ ok: true, redirect: "/dobredojde?m=abc" })).toEqual({
      redirect: "/dobredojde?m=abc",
    });
    expect(parseConfirmResponse({ ok: true, redirect: "/en/dobredojde?m=abc" })).toEqual({
      redirect: "/en/dobredojde?m=abc",
    });
  });

  test("never follows a redirect to another site", () => {
    for (const redirect of [
      "https://example.test/",
      "//example.test/",
      "/\\example.test/",
      "javascript:alert(1)",
      "",
      42,
    ]) {
      expect(parseConfirmResponse({ ok: true, redirect })).toEqual({ failure: "invalid" });
    }
  });

  test("reads the failure reason, and treats anything unexpected as invalid", () => {
    expect(parseConfirmResponse({ ok: false, reason: "expired" })).toEqual({ failure: "expired" });
    expect(parseConfirmResponse({ ok: false, reason: "invalid" })).toEqual({ failure: "invalid" });
    expect(parseConfirmResponse({ ok: false })).toEqual({ failure: "invalid" });
    expect(parseConfirmResponse(null)).toEqual({ failure: "invalid" });
    expect(parseConfirmResponse("<html>")).toEqual({ failure: "invalid" });
  });
});
