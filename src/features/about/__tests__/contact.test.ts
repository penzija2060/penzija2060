import { mailto } from "@/lib/contact";

describe("mailto", () => {
  it("is the address behind mailto:", () => {
    expect(mailto("kontakt@primer.example")).toBe("mailto:kontakt@primer.example");
  });

  it("percent-encodes the subject, spaces as %20 and Cyrillic as UTF-8", () => {
    expect(mailto("kontakt@primer.example", "Основачка група")).toBe(
      "mailto:kontakt@primer.example?subject=%D0%9E%D1%81%D0%BD%D0%BE%D0%B2%D0%B0%D1%87%D0%BA%D0%B0%20%D0%B3%D1%80%D1%83%D0%BF%D0%B0",
    );
    expect(mailto("kontakt@primer.example", "A & B?")).toBe(
      "mailto:kontakt@primer.example?subject=A%20%26%20B%3F",
    );
  });

  it("leaves the subject out when there is none or it is empty", () => {
    expect(mailto("kontakt@primer.example", "")).toBe("mailto:kontakt@primer.example");
  });

  it("keeps a plus in the address and never lets the address add a header or a recipient", () => {
    expect(mailto("kontakt+sajt@primer.example")).toBe("mailto:kontakt%2Bsajt@primer.example");
    expect(mailto("a@primer.example?bcc=b@primer.example&body=x")).not.toContain("?");
    expect(mailto("a@primer.example,b@primer.example")).not.toContain(",");
    expect(mailto(" a@primer.example ")).toBe("mailto:a@primer.example");
  });
});
