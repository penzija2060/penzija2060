import { generatePassword, hashPassword, ITERATIONS, verifyPassword } from "../utils/password";

describe("hashPassword and verifyPassword", () => {
  it("verifies the right password and rejects others", async () => {
    const stored = await hashPassword("correct horse");

    expect(stored).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    await expect(verifyPassword("correct horse", stored)).resolves.toBe(true);
    await expect(verifyPassword("correct hors", stored)).resolves.toBe(false);
    await expect(verifyPassword("", stored)).resolves.toBe(false);
  });

  it("hashes at the exported iteration count, which the dummy hash of a refused login follows", async () => {
    expect(ITERATIONS).toBe(100_000);
    expect(await hashPassword("pw")).toMatch(new RegExp("^pbkdf2[$]" + ITERATIONS + "[$]"));
  });

  it("salts every hash, and never holds the password", async () => {
    const first = await hashPassword("same");
    expect(first).not.toBe(await hashPassword("same"));
    expect(first).not.toContain("same");
  });

  it("answers no, and does not throw, for a stored value that is not one of ours", async () => {
    for (const stored of ["garbage", "", "pbkdf2$x$y$z", "pbkdf2$0$aa$bb", "bcrypt$10$aa$bb"]) {
      await expect(verifyPassword("x", stored)).resolves.toBe(false);
    }
  });

  it("reads the iteration count from the stored value, so the constant can change later", async () => {
    const stored = await hashPassword("pw");
    const [scheme, , salt, hash] = stored.split("$");
    await expect(verifyPassword("pw", `${scheme}$1000$${salt}$${hash}`)).resolves.toBe(false);
    await expect(verifyPassword("pw", stored)).resolves.toBe(true);
  });
});

describe("generatePassword", () => {
  it("is four groups of five readable characters, and never the same twice", () => {
    const password = generatePassword();
    expect(password).toMatch(/^([a-hjkmnp-z2-9]{5}-){3}[a-hjkmnp-z2-9]{5}$/);
    expect(generatePassword()).not.toBe(password);
  });

  it("never uses a character that can be mistaken for another", () => {
    for (let i = 0; i < 50; i += 1) {
      expect(generatePassword()).not.toMatch(/[0o1li]/);
    }
  });
});
