import { StatusError } from "expo-server";

import { createDb, type Db } from "@/db/client.server";

export type ServerEnv = {
  databaseUrl?: string;
  resendApiKey?: string;
  emailFrom: string;
  emailSenderIsTest: boolean;
  // Makes one address one row; never rotates.
  emailHmacKey: string;
  // Keys the rate limiter; may rotate.
  rateLimitSalt: string;
  publicOrigin?: string;
  viberUrl?: string;
  contactEmail?: string;
  // Fake data instead of the database. Never true in production.
  sampleMode: boolean;
  production: boolean;
};

// An empty value (`NAME=` in an env file) counts as unset.
const read = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

/**
 * The server's configuration, read from `process.env` on every call (never at module load, so
 * tests can stub it). In production a missing secret is an empty string and `requireDb()` fails
 * closed; the development defaults exist only outside production.
 */
export function serverEnv(): ServerEnv {
  const env = process.env;
  const production = env.NODE_ENV === "production";
  const databaseUrl = read(env.DATABASE_URL);
  const emailFrom =
    read(env.EMAIL_FROM) ?? (production ? "" : "Пензија 2060 <onboarding@resend.dev>");
  return {
    databaseUrl,
    resendApiKey: read(env.RESEND_API_KEY),
    emailFrom,
    emailSenderIsTest: emailFrom.includes("resend.dev"),
    emailHmacKey: read(env.EMAIL_HMAC_KEY) ?? (production ? "" : "dev-email-key"),
    rateLimitSalt: read(env.RATE_LIMIT_SALT) ?? (production ? "" : "dev-salt"),
    publicOrigin: read(env.PUBLIC_ORIGIN),
    viberUrl: read(env.VIBER_URL),
    contactEmail: read(env.CONTACT_EMAIL),
    sampleMode: !production && (!databaseUrl || env.SAMPLE_DATA === "1"),
    production,
  };
}

/**
 * The database for this request. Fails closed: in production a missing `DATABASE_URL`,
 * `EMAIL_HMAC_KEY` or `RATE_LIMIT_SALT` is a 503. In development without a database it is a
 * programming error: callers check `serverEnv().sampleMode` first and serve sample data.
 */
export function requireDb(): Db {
  const { databaseUrl, emailHmacKey, rateLimitSalt, production } = serverEnv();
  if (production && (!databaseUrl || !emailHmacKey || !rateLimitSalt)) {
    throw new StatusError(503);
  }
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set: check serverEnv().sampleMode before calling requireDb",
    );
  }
  return createDb(databaseUrl);
}
