import { count } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import {
  type Endorsement,
  endorsements,
  type Mp,
  mps,
  type ReviewAccount,
  reviewAccounts,
  type Supporter,
  supporters,
} from "@/db/schema";
import { hashPassword } from "@/features/review/utils/password";

import { must } from "./must";

// Everything here is fake and obviously so: reserved example addresses, numbered names.
let counter = 0;
const next = () => (counter += 1);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Inserts a pending supporter (unique hashes per call) and returns the row. */
export async function seedSupporter(
  db: AnyDb,
  overrides: Partial<typeof supporters.$inferInsert> = {},
): Promise<Supporter> {
  const n = next();
  const [row] = await db
    .insert(supporters)
    .values({
      email: `supporter-${n}@example.test`,
      emailHmac: `email-hmac-${n}`,
      confirmTokenHash: `confirm-token-hash-${n}`,
      confirmExpiresAt: new Date(Date.now() + 7 * DAY_MS),
      language: "mk",
      source: "/",
      consentVersion: "test-1",
      ...overrides,
    })
    .returning();
  return must(row, "seeded supporter");
}

/** Inserts a pending organisation endorsement and returns the row. */
export async function seedEndorsement(
  db: AnyDb,
  overrides: Partial<typeof endorsements.$inferInsert> = {},
): Promise<Endorsement> {
  const n = next();
  const [row] = await db
    .insert(endorsements)
    .values({
      kind: "organisation",
      name: `Здружение Пример ${n}`,
      slug: `zdruzenie-primer-${n}`,
      contactEmail: `contact-${n}@example.test`,
      publishConsentVersion: "test-1",
      ...overrides,
    })
    .returning();
  return must(row, "seeded endorsement");
}

/** Inserts an active member of the Assembly with a made-up name and returns the row. */
export async function seedMp(
  db: AnyDb,
  overrides: Partial<typeof mps.$inferInsert> = {},
): Promise<Mp> {
  const n = next();
  const [row] = await db
    .insert(mps)
    .values({
      id: `mp-${n}`,
      name: `Име Презиме ${n}`,
      party: "Партија А",
      constituency: "Изборна единица 1",
      ...overrides,
    })
    .returning();
  return must(row, "seeded mp");
}

// Hashing costs 100,000 PBKDF2 rounds; a test file seeds many accounts with a few passwords.
const hashes = new Map<string, Promise<string>>();
const hashOnce = (password: string) => {
  const known = hashes.get(password);
  if (known) return known;
  const hash = hashPassword(password);
  hashes.set(password, hash);
  return hash;
};

/**
 * Inserts an enabled review account with a made-up name and returns the row and its password in
 * the clear (the table holds only the hash).
 */
export async function seedReviewAccount(
  db: AnyDb,
  overrides: Partial<typeof reviewAccounts.$inferInsert> & { password?: string } = {},
): Promise<ReviewAccount & { password: string }> {
  const n = next();
  const { password = `correct-horse-${n}`, ...columns } = overrides;
  const [row] = await db
    .insert(reviewAccounts)
    .values({
      email: `reviewer-${n}@example.test`,
      name: `Уредник ${n}`,
      passwordHash: await hashOnce(password),
      ...columns,
    })
    .returning();
  return { ...must(row, "seeded review account"), password };
}

/** The number of rows in `supporters`, whatever their status. */
export async function supporterRowCount(db: AnyDb): Promise<number> {
  const [row] = await db.select({ total: count() }).from(supporters);
  return must(row, "count row").total;
}
