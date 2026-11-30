import { REVIEW_ERROR_CODES, isReviewErrorCode, parseAction } from "../utils/rules";

const ID = "844cc6b4-6299-4f8e-bc99-daa48cb23a23";

describe("parseAction accepts every action shape", () => {
  it("login and logout", () => {
    expect(
      parseAction({ action: "login", email: " Уредник@Example.test ", password: "a b" }),
    ).toEqual({ action: "login", email: "Уредник@Example.test", password: "a b" });
    expect(parseAction({ action: "logout" })).toEqual({ action: "logout" });
  });

  it("approving and rejecting an endorsement", () => {
    expect(
      parseAction({
        action: "decideEndorsement",
        id: 7,
        decision: "approved",
        verifiedHow: " official email 2026-12-03 ",
      }),
    ).toEqual({
      action: "decideEndorsement",
      id: 7,
      decision: "approved",
      verifiedHow: "official email 2026-12-03",
    });
    expect(
      parseAction({ action: "decideEndorsement", id: 7, decision: "rejected", reason: "party" }),
    ).toEqual({ action: "decideEndorsement", id: 7, decision: "rejected", reason: "party" });
  });

  it("a roadmap status with and without progress and date, and with them cleared", () => {
    expect(parseAction({ action: "setRoadmap", key: "milestone-3", status: "current" })).toEqual({
      action: "setRoadmap",
      key: "milestone-3",
      status: "current",
    });
    expect(
      parseAction({
        action: "setRoadmap",
        key: "milestone-3",
        status: "done",
        progress: 12,
        date: "2026-12-03",
      }),
    ).toEqual({
      action: "setRoadmap",
      key: "milestone-3",
      status: "done",
      progress: 12,
      date: "2026-12-03",
    });
    expect(
      parseAction({
        action: "setRoadmap",
        key: "milestone-3",
        status: "done",
        progress: null,
        date: null,
      }),
    ).toEqual({
      action: "setRoadmap",
      key: "milestone-3",
      status: "done",
      progress: null,
      date: null,
    });
  });

  it("an MP position with a source, and a no-reply one without a date or a source", () => {
    expect(
      parseAction({
        action: "setMpPosition",
        mpId: ID,
        position: "for",
        date: "2026-12-03",
        sourceUrl: " https://primer.example/izjava ",
        note: " на седница ",
      }),
    ).toEqual({
      action: "setMpPosition",
      mpId: ID,
      position: "for",
      date: "2026-12-03",
      sourceUrl: "https://primer.example/izjava",
      note: "на седница",
    });
    expect(parseAction({ action: "setMpPosition", mpId: ID, position: "no_reply" })).toEqual({
      action: "setMpPosition",
      mpId: ID,
      position: "no_reply",
      date: null,
    });
  });

  it("a letter to some members on a day", () => {
    expect(
      parseAction({ action: "recordLetter", mpIds: [ID, "b", ID], date: "2026-12-03" }),
    ).toEqual({ action: "recordLetter", mpIds: [ID, "b", ID], date: "2026-12-03" });
  });
});

describe("parseAction refuses what is not an action", () => {
  const decide = (extra: Record<string, unknown>) => ({
    action: "decideEndorsement",
    id: 1,
    decision: "rejected",
    ...extra,
  });

  it("a rejection without a reason, and one with a reason that is not on the list", () => {
    expect(parseAction(decide({}))).toBeNull();
    expect(parseAction(decide({ reason: "" }))).toBeNull();
    expect(parseAction(decide({ reason: "because" }))).toBeNull();
    expect(parseAction(decide({ reason: "PARTY" }))).toBeNull();
  });

  it("a bad enum: the decision, the position", () => {
    expect(parseAction({ action: "decideEndorsement", id: 1, decision: "maybe" })).toBeNull();
    expect(
      parseAction({ action: "setMpPosition", mpId: ID, position: "abstain", date: "2026-12-03" }),
    ).toBeNull();
  });

  it("a date that is not an ISO day, or not a day at all", () => {
    for (const date of ["03.12.2026", "2026-12-3", "2026-13-01", "2026-02-30", "", 20261203]) {
      expect(
        parseAction({ action: "setRoadmap", key: "milestone-3", status: "done", date }),
      ).toBeNull();
      expect(parseAction({ action: "recordLetter", mpIds: [ID], date })).toBeNull();
      expect(parseAction({ action: "setMpPosition", mpId: ID, position: "for", date })).toBeNull();
    }
    expect(parseAction({ action: "recordLetter", mpIds: [ID] })).toBeNull();
  });

  it("an unknown action, and a body that names none", () => {
    expect(parseAction({ action: "deleteEverything" })).toBeNull();
    expect(parseAction({ action: "" })).toBeNull();
    expect(parseAction({})).toBeNull();
    expect(parseAction(null)).toBeNull();
    expect(parseAction("login")).toBeNull();
    expect(parseAction([{ action: "logout" }])).toBeNull();
  });

  it("an id that is not a positive whole number, and text of the wrong type", () => {
    for (const id of [0, -1, 1.5, "1", null, Number.NaN]) {
      expect(
        parseAction({ action: "decideEndorsement", id, decision: "approved", verifiedHow: "x" }),
      ).toBeNull();
    }
    expect(parseAction({ action: "login", email: 7, password: "x" })).toBeNull();
    expect(parseAction({ action: "login", email: "a@b.test", password: "" })).toBeNull();
    expect(parseAction({ action: "login", email: " ", password: "x" })).toBeNull();
    expect(parseAction({ action: "setRoadmap", key: "", status: "done" })).toBeNull();
    expect(parseAction({ action: "setRoadmap", key: "milestone-3", status: 3 })).toBeNull();
    expect(
      parseAction({ action: "setRoadmap", key: "milestone-3", status: "done", progress: 1.5 }),
    ).toBeNull();
    expect(
      parseAction({ action: "setRoadmap", key: "milestone-3", status: "done", progress: "3" }),
    ).toBeNull();
  });

  it("a list of members that is empty, too long, or not a list of text", () => {
    expect(parseAction({ action: "recordLetter", mpIds: [], date: "2026-12-03" })).toBeNull();
    expect(parseAction({ action: "recordLetter", mpIds: [1], date: "2026-12-03" })).toBeNull();
    expect(parseAction({ action: "recordLetter", mpIds: [""], date: "2026-12-03" })).toBeNull();
    expect(parseAction({ action: "recordLetter", mpIds: ID, date: "2026-12-03" })).toBeNull();
    expect(
      parseAction({
        action: "recordLetter",
        mpIds: Array.from({ length: 501 }, (_, index) => `mp-${index}`),
        date: "2026-12-03",
      }),
    ).toBeNull();
  });

  it("text longer than anything a reviewer types", () => {
    const long = "x".repeat(3000);
    expect(
      parseAction({
        action: "decideEndorsement",
        id: 1,
        decision: "approved",
        verifiedHow: long,
      }),
    ).toBeNull();
    expect(
      parseAction({
        action: "setMpPosition",
        mpId: ID,
        position: "for",
        date: "2026-12-03",
        sourceUrl: `https://primer.example/${long}`,
      }),
    ).toBeNull();
    expect(parseAction({ action: "login", email: `${long}@x.test`, password: "x" })).toBeNull();
  });
});

describe("the error codes the page can translate", () => {
  it("knows the rule codes and the transport ones, and nothing else", () => {
    for (const code of ["verified_how_required", "already_decided", "body", "session", "login"]) {
      expect(isReviewErrorCode(code)).toBe(true);
      expect(REVIEW_ERROR_CODES).toContain(code);
    }
    expect(isReviewErrorCode("select * from supporters")).toBe(false);
    expect(isReviewErrorCode(undefined)).toBe(false);
    expect(isReviewErrorCode(404)).toBe(false);
  });
});
