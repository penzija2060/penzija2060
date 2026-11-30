import { readFileSync } from "node:fs";
import path from "node:path";

import { StatusError } from "expo-server";

import { requireDb, serverEnv } from "../env.server";

const ORIGINAL_ENV = process.env;

function stubEnv(values: Record<string, string>) {
  // Start from an empty environment so nothing from the machine leaks in.
  process.env = { ...values } as NodeJS.ProcessEnv;
}

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
}

let consoleError: jest.SpyInstance;

beforeEach(() => {
  consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  process.env = ORIGINAL_ENV;
  consoleError.mockRestore();
});

describe("env.server source", () => {
  it("reads NODE_ENV as the literal process.env.NODE_ENV, which the export inlines", () => {
    // Behaviour tests cannot see this: an alias (`const env = process.env; env.NODE_ENV`) works in
    // Jest but is left to run time in the server bundle, where NODE_ENV may be unset.
    const source = readFileSync(path.join(__dirname, "..", "env.server.ts"), "utf8");
    expect(source).toContain('process.env.NODE_ENV === "production"');
    expect(source).not.toMatch(/(?<!process\.)\benv\.NODE_ENV/);
  });
});

describe("serverEnv in production", () => {
  it("is never in sample mode, and requireDb answers 503 without DATABASE_URL", () => {
    stubEnv({ NODE_ENV: "production", EMAIL_HMAC_KEY: "k", RATE_LIMIT_SALT: "s" });
    expect(serverEnv().sampleMode).toBe(false);
    const error = thrownBy(requireDb);
    expect(error).toBeInstanceOf(StatusError);
    expect(error).toMatchObject({ status: 503 });
  });

  it("requireDb answers 503 without EMAIL_HMAC_KEY", () => {
    stubEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://user:pass@localhost/db",
      RATE_LIMIT_SALT: "s",
    });
    expect(thrownBy(requireDb)).toMatchObject({ status: 503 });
  });

  it("logs the names of the missing variables, never a value", () => {
    stubEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://user:secret-password@localhost/db",
      RATE_LIMIT_SALT: "secret-salt",
    });
    expect(thrownBy(requireDb)).toMatchObject({ status: 503 });
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = String(consoleError.mock.calls[0]?.[0]);
    expect(logged).toContain("EMAIL_HMAC_KEY");
    expect(logged).not.toContain("DATABASE_URL");
    expect(logged).not.toContain("RATE_LIMIT_SALT");
    expect(logged).not.toContain("secret-password");
    expect(logged).not.toContain("secret-salt");
  });

  it("logs every missing name when nothing is set", () => {
    stubEnv({ NODE_ENV: "production" });
    expect(thrownBy(requireDb)).toMatchObject({ status: 503 });
    expect(String(consoleError.mock.calls[0]?.[0])).toContain(
      "DATABASE_URL, EMAIL_HMAC_KEY, RATE_LIMIT_SALT",
    );
  });

  it("requireDb answers 503 without RATE_LIMIT_SALT", () => {
    stubEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://user:pass@localhost/db",
      EMAIL_HMAC_KEY: "k",
    });
    expect(thrownBy(requireDb)).toMatchObject({ status: 503 });
  });

  it("returns a database when all three are set", () => {
    stubEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://user:pass@localhost/db",
      EMAIL_HMAC_KEY: "k",
      RATE_LIMIT_SALT: "s",
    });
    expect(requireDb()).toBeDefined();
  });

  it("has no development defaults", () => {
    stubEnv({ NODE_ENV: "production" });
    expect(serverEnv()).toMatchObject({ emailHmacKey: "", rateLimitSalt: "", production: true });
  });
});

describe("serverEnv in development", () => {
  it("falls back to sample mode and the development defaults without DATABASE_URL", () => {
    stubEnv({ NODE_ENV: "development" });
    expect(serverEnv()).toMatchObject({
      sampleMode: true,
      production: false,
      emailHmacKey: "dev-email-key",
      rateLimitSalt: "dev-salt",
    });
  });

  it("uses the test sender when EMAIL_FROM is unset", () => {
    stubEnv({ NODE_ENV: "development" });
    expect(serverEnv().emailFrom).toBe("Пензија 2060 <onboarding@resend.dev>");
    expect(serverEnv().emailSenderIsTest).toBe(true);
  });

  it("is not a test sender when EMAIL_FROM is a real address", () => {
    stubEnv({ NODE_ENV: "development", EMAIL_FROM: "Пензија 2060 <hello@example.org>" });
    expect(serverEnv().emailSenderIsTest).toBe(false);
  });

  it("uses the database when DATABASE_URL is set, unless SAMPLE_DATA=1", () => {
    stubEnv({ NODE_ENV: "development", DATABASE_URL: "postgres://user:pass@localhost/db" });
    expect(serverEnv().sampleMode).toBe(false);
    stubEnv({
      NODE_ENV: "development",
      DATABASE_URL: "postgres://user:pass@localhost/db",
      SAMPLE_DATA: "1",
    });
    expect(serverEnv().sampleMode).toBe(true);
  });

  it("treats an empty value like a missing one", () => {
    stubEnv({ NODE_ENV: "development", DATABASE_URL: "", RESEND_API_KEY: "" });
    expect(serverEnv()).toMatchObject({ sampleMode: true, databaseUrl: undefined });
    expect(serverEnv().resendApiKey).toBeUndefined();
  });

  it("requireDb without a database is a plain error, not a 503", () => {
    stubEnv({ NODE_ENV: "development" });
    const error = thrownBy(requireDb);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(StatusError);
  });
});

describe("the public settings of the About page", () => {
  it("reads the contact address and the repository, and leaves them out when unset or empty", () => {
    stubEnv({ NODE_ENV: "production" });
    expect(serverEnv()).toMatchObject({ contactEmail: undefined, repositoryUrl: undefined });

    stubEnv({
      NODE_ENV: "production",
      CONTACT_EMAIL: " kontakt@primer.example ",
      REPOSITORY_URL: "https://github.com/primer/penzija-2060",
    });
    expect(serverEnv()).toMatchObject({
      contactEmail: "kontakt@primer.example",
      repositoryUrl: "https://github.com/primer/penzija-2060",
    });

    stubEnv({ NODE_ENV: "production", CONTACT_EMAIL: "", REPOSITORY_URL: "  " });
    expect(serverEnv()).toMatchObject({ contactEmail: undefined, repositoryUrl: undefined });
  });
});
