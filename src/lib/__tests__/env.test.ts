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

afterEach(() => {
  process.env = ORIGINAL_ENV;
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
