// Writes the roadmap's milestones and demands (`ROADMAP_SEED`) to the database:
//   pnpm roadmap:seed          (reads DATABASE_URL from the environment or from .env.local)
// Safe to run again: an item is inserted by its key, and an existing one gets its new texts and
// titles but keeps the status, progress and date the review page has set. Prints "21 items".
import { createDb } from "@/db/client.server";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { upsertSeed } from "@/features/roadmap/repository.server";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("roadmap-seed: DATABASE_URL is not set (export it, or put it in .env.local)");
    process.exitCode = 1;
    return;
  }
  const written = await upsertSeed(createDb(url), ROADMAP_SEED);
  console.log(`${written} items`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
