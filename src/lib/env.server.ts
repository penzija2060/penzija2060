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
  // The public repository, linked from the licence card on the About page once it exists.
  repositoryUrl?: string;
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
  // Written as the literal `process.env.NODE_ENV`, never through the `env` alias: Metro and
  // babel-preset-expo replace only that exact member chain when `pnpm export:web` builds the
  // server bundle, and a Cloudflare Worker may not set NODE_ENV at run time. Through an alias the
  // check would read an unset variable on the deployed site, `production` would be false, and the
  // site would fail open (sample data, the public development keys, no 503).
  const production = process.env.NODE_ENV === "production";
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
    repositoryUrl: read(env.REPOSITORY_URL),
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
  if (production) {
    const missing = [
      ["DATABASE_URL", databaseUrl],
      ["EMAIL_HMAC_KEY", emailHmacKey],
      ["RATE_LIMIT_SALT", rateLimitSalt],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);
    if (missing.length > 0) {
      // Names only, never values: a misconfigured deploy has to be diagnosable from the logs.
      console.error(`requireDb: missing environment variables: ${missing.join(", ")}`);
      throw new StatusError(503);
    }
  }
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set: check serverEnv().sampleMode before calling requireDb",
    );
  }
  return createDb(databaseUrl);
}
