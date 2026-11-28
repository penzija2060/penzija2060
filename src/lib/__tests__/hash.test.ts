import { hmac, sha256 } from "../hash";

describe("hash", () => {
  it("sha256 returns lowercase hex of the UTF-8 text", async () => {
    expect(await sha256("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(await sha256("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    expect(await sha256("Пензија")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hmac matches the RFC 4231 test case 2", async () => {
    expect(await hmac("Jefe", "what do ya want for nothing?")).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
  });

  it("hmac depends on the key", async () => {
    expect(await hmac("a", "x")).not.toBe(await hmac("b", "x"));
  });
});
