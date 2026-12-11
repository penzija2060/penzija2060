import { mailtoHref } from "../utils/mailto";

describe("mailtoHref", () => {
  it("puts the address and the encoded subject in one link", () => {
    const href = mailtoHref("A.B@sobranie.mk", "Прашање од избирач");
    expect(href).toBe(`mailto:A.B@sobranie.mk?subject=${encodeURIComponent("Прашање од избирач")}`);
    expect(new URL(href).searchParams.get("subject")).toBe("Прашање од избирач");
  });

  it("reads a percent sign and an ampersand back unchanged", () => {
    const href = mailtoHref("A.B@sobranie.mk", "50% & more");
    expect(new URL(href).searchParams.get("subject")).toBe("50% & more");
  });
});
