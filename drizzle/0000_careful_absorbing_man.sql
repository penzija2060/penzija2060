CREATE TYPE "public"."endorsement_kind" AS ENUM('organisation', 'person');--> statement-breakpoint
CREATE TYPE "public"."endorsement_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."mp_position_kind" AS ENUM('for', 'against', 'partial', 'no_reply');--> statement-breakpoint
CREATE TYPE "public"."roadmap_kind" AS ENUM('milestone', 'demand');--> statement-breakpoint
CREATE TYPE "public"."roadmap_lane" AS ENUM('now', 'later');--> statement-breakpoint
CREATE TYPE "public"."supporter_status" AS ENUM('pending', 'confirmed', 'deleted');--> statement-breakpoint
CREATE TABLE "endorsements" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" "endorsement_kind" NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"title" text,
	"website" text,
	"logo_key" text,
	"quote" text,
	"contact_email" text NOT NULL,
	"publish_consent_version" text NOT NULL,
	"status" "endorsement_status" DEFAULT 'pending' NOT NULL,
	"reason" text,
	"signed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"verified_how" text,
	"verified_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	CONSTRAINT "endorsements_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "mp_positions" (
	"id" serial PRIMARY KEY NOT NULL,
	"mp_id" text NOT NULL,
	"position" "mp_position_kind" NOT NULL,
	"date" date,
	"source_url" text,
	"note" text,
	"letter_sent_at" timestamp with time zone,
	"recorded_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mps" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"party" text NOT NULL,
	"constituency" text,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"failed_attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_accounts_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "review_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "roadmap_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"kind" "roadmap_kind" NOT NULL,
	"lane" "roadmap_lane" NOT NULL,
	"order" integer NOT NULL,
	"title_mk" text NOT NULL,
	"title_en" text NOT NULL,
	"text_mk" text NOT NULL,
	"text_en" text NOT NULL,
	"status" text NOT NULL,
	"target" integer,
	"progress" integer,
	"date" date,
	"source_url" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roadmap_items_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "supporters" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text,
	"email_hmac" text,
	"confirm_token_hash" text NOT NULL,
	"confirm_expires_at" timestamp with time zone NOT NULL,
	"manage_token_hash" text,
	"status" "supporter_status" DEFAULT 'pending' NOT NULL,
	"number" integer,
	"language" text NOT NULL,
	"source" text NOT NULL,
	"consent_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "supporters_email_hmac_unique" UNIQUE("email_hmac"),
	CONSTRAINT "supporters_confirm_token_hash_unique" UNIQUE("confirm_token_hash"),
	CONSTRAINT "supporters_manage_token_hash_unique" UNIQUE("manage_token_hash"),
	CONSTRAINT "supporters_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "mp_positions" ADD CONSTRAINT "mp_positions_mp_id_mps_id_fk" FOREIGN KEY ("mp_id") REFERENCES "public"."mps"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_sessions" ADD CONSTRAINT "review_sessions_account_id_review_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."review_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mp_positions_mp_id_idx" ON "mp_positions" USING btree ("mp_id");
--> statement-breakpoint
-- Added by hand (drizzle-kit does not generate it): supporter numbers, assigned when a pledge is confirmed.
CREATE SEQUENCE IF NOT EXISTS supporter_number_seq;
