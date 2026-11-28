import { isDemandStatus } from "../types";
import { statusTone } from "../utils/tone";

describe("statusTone", () => {
  it("maps each demand status to the tone that means it", () => {
    expect(statusTone("demand", "none")).toBe("bad");
    expect(statusTone("demand", "draft")).toBe("mid");
    expect(statusTone("demand", "partial")).toBe("mid");
    expect(statusTone("demand", "here")).toBe("good");
    expect(statusTone("demand", "proposal")).toBe("neutral");
  });

  it("maps each milestone status the same way", () => {
    expect(statusTone("milestone", "current")).toBe("mid");
    expect(statusTone("milestone", "done")).toBe("good");
    expect(statusTone("milestone", "next")).toBe("neutral");
    expect(statusTone("milestone", "later")).toBe("neutral");
  });

  it("gives a status it does not know the neutral tone, never one that claims something", () => {
    expect(statusTone("demand", "mystery")).toBe("neutral");
    expect(statusTone("demand", "done")).toBe("neutral");
  });
});

describe("isDemandStatus", () => {
  it("knows the five demand statuses and nothing else", () => {
    for (const status of ["none", "draft", "partial", "here", "proposal"]) {
      expect(isDemandStatus(status)).toBe(true);
    }
    expect(isDemandStatus("done")).toBe(false);
  });
});
