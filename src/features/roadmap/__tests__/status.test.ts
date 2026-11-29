import "@/bootstrap";

import { DEMAND_STATUSES, MILESTONE_STATUSES } from "../types";
import { statusesFor, statusLabel } from "../utils/status";

describe("statusesFor", () => {
  it("lists the statuses a milestone and a demand may have, in the order a reviewer reads them", () => {
    expect(statusesFor("milestone")).toEqual(["done", "current", "next", "later"]);
    expect(statusesFor("demand")).toEqual(["none", "draft", "partial", "here", "proposal"]);
  });

  it("agrees with the lists the types narrow by", () => {
    expect(statusesFor("milestone")).toEqual([...MILESTONE_STATUSES]);
    expect(statusesFor("demand")).toEqual([...DEMAND_STATUSES]);
  });

  it("returns a copy, so a caller cannot change the list", () => {
    statusesFor("demand").push("mystery");
    expect(statusesFor("demand")).not.toContain("mystery");
  });
});

describe("statusLabel", () => {
  it("words each milestone status in the language", () => {
    expect(statusLabel("milestone", "done", "mk")).toBe("направено");
    expect(statusLabel("milestone", "current", "mk")).toBe("во тек");
    expect(statusLabel("milestone", "next", "en")).toBe("next");
    expect(statusLabel("milestone", "later", "en")).toBe("later");
  });

  it("words each demand status in the language", () => {
    expect(statusLabel("demand", "none", "mk")).toBe("нема");
    expect(statusLabel("demand", "partial", "mk")).toBe("делумно");
    expect(statusLabel("demand", "here", "en")).toBe("here");
    expect(statusLabel("demand", "proposal", "en")).toBe("proposal");
  });

  it("has a word for every status in both languages (never the missing-key path)", () => {
    for (const kind of ["milestone", "demand"] as const) {
      for (const status of statusesFor(kind)) {
        for (const language of ["mk", "en"] as const) {
          const label = statusLabel(kind, status, language);
          expect(label).not.toBe("");
          expect(label).not.toMatch(/^path\./);
        }
      }
    }
  });

  it("shows a status it does not know as it is stored, never as another kind's word", () => {
    expect(statusLabel("demand", "mystery", "en")).toBe("mystery");
    expect(statusLabel("demand", "done", "mk")).toBe("done");
    expect(statusLabel("milestone", "proposal", "mk")).toBe("proposal");
  });
});
