import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

// `generate` only diffs the schema and needs no database; `migrate` and `studio` do.
const databaseUrl = process.env.DATABASE_URL ?? "postgres://localhost/penzija-2060-generate-only";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl },
});
