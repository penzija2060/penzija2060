import { nextNumber } from "@/features/supporters/utils/counts";

import { splitCount, supporterLabel } from "../utils/counts";

describe("supporterLabel", () => {
  it("frames a small count as a step towards the first hundred, never a bare number", () => {
    expect(supporterLabel(0, "mk")).toEqual({
      value: "0\u00A0од првите 100",
      label: "поддржувачи",
    });
    expect(supporterLabel(42, "mk").value).toBe("42\u00A0од првите 100");
    expect(supporterLabel(99, "en")).toEqual({
      value: "99\u00A0of the first 100",
      label: "supporters",
    });
  });

  it("shows the count itself from 100, grouped as the language groups numbers", () => {
    expect(supporterLabel(100, "mk")).toEqual({ value: "100", label: "поддржувачи" });
    expect(supporterLabel(1247, "mk").value).toBe("1.247");
    expect(supporterLabel(1247, "en").value).toBe("1,247");
  });

  it("agrees the noun with the count: 101 and 121 take the singular in Macedonian, 111 does not", () => {
    expect(supporterLabel(101, "mk").label).toBe("поддржувач");
    expect(supporterLabel(121, "mk").label).toBe("поддржувач");
    expect(supporterLabel(111, "mk").label).toBe("поддржувачи");
    expect(supporterLabel(1247, "mk").label).toBe("поддржувачи");
    expect(supporterLabel(101, "en").label).toBe("supporters");
  });
});

describe("nextNumber", () => {
  it("is one more than the last number ever assigned", () => {
    expect(nextNumber(0)).toBe(1);
    expect(nextNumber(1247)).toBe(1248);
  });

  it("follows the last assigned number, not the count: a deleted pledge retires its number", () => {
    const lastAssigned = 2;
    const confirmed = 1;
    expect(nextNumber(lastAssigned)).toBe(3);
    expect(nextNumber(lastAssigned)).not.toBe(confirmed + 1);
  });
});

describe("splitCount", () => {
  it("splits a leading number from the words after it", () => {
    expect(splitCount("42\u00A0од првите 100")).toEqual({ figure: "42", rest: "од првите 100" });
    expect(splitCount("10\u00A0места")).toEqual({ figure: "10", rest: "места" });
    expect(splitCount("1.247")).toEqual({ figure: "1.247", rest: "" });
  });

  it("leaves text without a leading number whole", () => {
    expect(splitCount("поддржувачи")).toEqual({ figure: "поддржувачи", rest: "" });
  });
});
