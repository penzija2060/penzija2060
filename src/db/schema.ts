import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// What this database holds about a person: an email (until deleted), its HMAC, the consent version,
// language, source page, timestamps, the supporter number and token hashes. Nothing else.

export const supporterStatus = pgEnum("supporter_status", ["pending", "confirmed", "deleted"]);
export const endorsementKind = pgEnum("endorsement_kind", ["organisation", "person"]);
export const endorsementStatus = pgEnum("endorsement_status", ["pending", "approved", "rejected"]);
export const mpPositionKind = pgEnum("mp_position_kind", ["for", "against", "partial", "no_reply"]);
export const roadmapKind = pgEnum("roadmap_kind", ["milestone", "demand"]);
export const roadmapLane = pgEnum("roadmap_lane", ["now", "later"]);

// People who pledged. The unique `email_hmac` makes one address one row; deleting a pledge clears
// `email`, `email_hmac` and `manage_token_hash` and keeps the retired `number`. The numbers come
// from the sequence `supporter_number_seq` (created in the migration, assigned in the one UPDATE
// that confirms): unique and increasing, not gapless.
export const supporters = pgTable("supporters", {
  id: serial("id").primaryKey(),
  email: text("email"),
  emailHmac: text("email_hmac").unique(),
  // SHA-256 of the confirmation token; kept after confirmation, the expiry applies while pending.
  confirmTokenHash: text("confirm_token_hash").notNull().unique(),
  confirmExpiresAt: timestamp("confirm_expires_at", { withTimezone: true }).notNull(),
  // SHA-256 of the manage token issued on confirmation (welcome page and deletion).
  manageTokenHash: text("manage_token_hash").unique(),
  status: supporterStatus("status").notNull().default("pending"),
  number: integer("number").unique(),
  language: text("language").notNull(),
  // The page the visitor joined from.
  source: text("source").notNull(),
  consentVersion: text("consent_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// Organisations and people who endorse the agreement. Published only when approved, with the
// submitter's consent to publish and a recorded way the endorsement was verified.
export const endorsements = pgTable("endorsements", {
  id: serial("id").primaryKey(),
  kind: endorsementKind("kind").notNull(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  // The role or sector.
  title: text("title"),
  website: text("website"),
  logoKey: text("logo_key"),
  quote: text("quote"),
  // For the review page only; never published. Required to sign, removed when a reviewer rejects
  // the endorsement (the privacy page says so), hence nullable.
  contactEmail: text("contact_email"),
  publishConsentVersion: text("publish_consent_version").notNull(),
  status: endorsementStatus("status").notNull().default("pending"),
  // Why a reviewer rejected it.
  reason: text("reason"),
  signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedHow: text("verified_how"),
  verifiedBy: text("verified_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
});

// Members of the Assembly; `id` is the id from opendata.sobranie.mk.
export const mps = pgTable("mps", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  party: text("party").notNull(),
  constituency: text("constituency"),
  // The official address at the Assembly; nullable for the migration window only.
  email: text("email"),
  active: boolean("active").notNull().default(true),
});

// Append-only history: a new position is a new row, never an update. Every position except
// `no_reply` needs `date` and `source_url` (checked on the review page).
export const mpPositions = pgTable(
  "mp_positions",
  {
    id: serial("id").primaryKey(),
    mpId: text("mp_id")
      .notNull()
      .references(() => mps.id),
    position: mpPositionKind("position").notNull(),
    date: date("date", { mode: "string" }),
    sourceUrl: text("source_url"),
    note: text("note"),
    letterSentAt: timestamp("letter_sent_at", { withTimezone: true }),
    // The review account that recorded it.
    recordedBy: text("recorded_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("mp_positions_mp_id_idx").on(table.mpId)],
);

// The milestones and demands the review page updates weekly. `ROADMAP_SEED` is the initial set.
export const roadmapItems = pgTable("roadmap_items", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  kind: roadmapKind("kind").notNull(),
  lane: roadmapLane("lane").notNull(),
  order: integer("order").notNull(),
  titleMk: text("title_mk").notNull(),
  titleEn: text("title_en").notNull(),
  textMk: text("text_mk").notNull(),
  textEn: text("text_en").notNull(),
  // Milestone: done | current | next | later. Demand: none | draft | partial | here | proposal.
  status: text("status").notNull(),
  target: integer("target"),
  progress: integer("progress"),
  date: date("date", { mode: "string" }),
  sourceUrl: text("source_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  // The review account that made the latest change; null for a row nobody has changed since the
  // seed (`upsertSeed` never touches it).
  updatedBy: text("updated_by"),
});

// Fixed-window rate limiting; `key` is an HMAC, never an address. Expired rows are deleted.
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// People who may review on /pregled. Accounts are created from the CLI, never seeded.
export const reviewAccounts = pgTable("review_accounts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  // Shown as the reviewer ("recorded by").
  name: text("name").notNull(),
  // PBKDF2-SHA256 (Web Crypto, so it also runs on EAS Hosting): "pbkdf2$<iterations>$<salt>$<hash>".
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Login sessions; the cookie holds a random token, the table only its SHA-256.
export const reviewSessions = pgTable("review_sessions", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id")
    .notNull()
    .references(() => reviewAccounts.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Supporter = typeof supporters.$inferSelect;
export type Endorsement = typeof endorsements.$inferSelect;
export type ReviewAccount = typeof reviewAccounts.$inferSelect;
export type Mp = typeof mps.$inferSelect;
export type MpPosition = typeof mpPositions.$inferSelect;
export type RoadmapItem = typeof roadmapItems.$inferSelect;
