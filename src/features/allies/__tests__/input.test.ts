import { AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import { parseEndorsement } from "../utils/input";

const valid = {
  kind: "person",
  name: "Име Презиме",
  contactEmail: "A@Example.test",
  publishConsentVersion: AGREEMENT_CONSENT_VERSION,
  language: "en",
};

describe("parseEndorsement", () => {
  it("returns the input as it is stored: trimmed, the address normalised, the website as a URL", () => {
    expect(
      parseEndorsement({
        ...valid,
        name: "  Име   Презиме ",
        title: " економист ",
        website: " https://Primer.example ",
        quote: " Реченица. ",
      }),
    ).toEqual({
      ok: true,
      value: {
        kind: "person",
        name: "Име Презиме",
        title: "економист",
        website: "https://primer.example/",
        quote: "Реченица.",
        contactEmail: "a@example.test",
        publishConsentVersion: AGREEMENT_CONSENT_VERSION,
        language: "en",
      },
    });
  });

  it("leaves out an optional field that is empty, null or only spaces", () => {
    const parsed = parseEndorsement({ ...valid, title: "", website: null, quote: "   " });
    expect(parsed).toEqual({
      ok: true,
      value: {
        kind: "person",
        name: "Име Презиме",
        contactEmail: "a@example.test",
        publishConsentVersion: AGREEMENT_CONSENT_VERSION,
        language: "en",
      },
    });
  });

  it("reports the first problem as a translation key, in the order of the form", () => {
    expect(parseEndorsement({ ...valid, name: "A", contactEmail: "x" })).toEqual({
      ok: false,
      error: "allies.form.nameInvalid",
    });
    expect(parseEndorsement({ ...valid, contactEmail: "x", publishConsentVersion: "" })).toEqual({
      ok: false,
      error: "allies.form.emailInvalid",
    });
  });

  it("counts a letter outside the basic plane as one, not two", () => {
    expect(parseEndorsement({ ...valid, quote: "😀".repeat(280) }).ok).toBe(true);
    expect(parseEndorsement({ ...valid, quote: "😀".repeat(281) }).ok).toBe(false);
  });

  it.each([
    ["a NUL", "a\u0000@b.co"],
    ["a bidi override", "a\u202E@b.co"],
    ["a zero-width space", "a\u200B@b.co"],
    ["a tab inside", "a\t@b.co"],
    ["a zero-width joiner in the domain", "a@b\u200D.co"],
  ])("refuses an address with %s as an invalid address", (_name, contactEmail) => {
    expect(parseEndorsement({ ...valid, contactEmail })).toEqual({
      ok: false,
      error: "allies.form.emailInvalid",
    });
  });

  it("still trims the spaces, tabs and line breaks around an address that was pasted", () => {
    const parsed = parseEndorsement({ ...valid, contactEmail: "\t A@Example.test \n" });
    expect(parsed.ok && parsed.value.contactEmail).toBe("a@example.test");
  });
});
