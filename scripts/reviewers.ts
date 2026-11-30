// Accounts for the review page (/pregled):
//   pnpm reviewers add <email> <name…>   makes the account and prints a one-time password
//   pnpm reviewers reset <email>         a new password; also unlocks, enables and signs out
//   pnpm reviewers disable <email>       can no longer sign in; its sessions end
//   pnpm reviewers list                  email, name and state of every account
// Reads DATABASE_URL from the environment or from .env.local. The name is shown on everything the
// account records (an endorsement's reviewer, an MP position's "recorded by"): a role such as
// "Уредник на Пензија 2060" does, and a person's name is the maintainer's to choose. The password
// is printed once and stored only as a hash: pass it on in person or over a private channel.
import { createDb } from "@/db/client.server";
import {
  addReviewer,
  disableReviewer,
  listReviewers,
  resetReviewer,
} from "@/features/review/accounts.server";

const USAGE = "usage: pnpm reviewers add <email> <name…> | reset <email> | disable <email> | list";

function printPassword(email: string, password: string) {
  console.log(`email:    ${email}`);
  console.log(`password: ${password}`);
  console.log(
    "Shown only now. Pass it on in person or over a private channel; sign in at /pregled.",
  );
}

async function main() {
  const [command, email = "", ...rest] = process.argv.slice(2);
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (export it, or put it in .env.local)");
  const db = createDb(url);

  switch (command) {
    case "add": {
      const name = rest.join(" ");
      if (email === "" || name.trim() === "") throw new Error(USAGE);
      const added = await addReviewer(db, email, name);
      console.log(`added ${added.name}`);
      printPassword(added.email, added.password);
      return;
    }
    case "reset": {
      if (email === "") throw new Error(USAGE);
      const reset = await resetReviewer(db, email);
      console.log(
        `reset ${reset.name}; its sessions are signed out${reset.wasDisabled ? "; the account is enabled again" : ""}`,
      );
      printPassword(reset.email, reset.password);
      return;
    }
    case "disable": {
      if (email === "") throw new Error(USAGE);
      const { name } = await disableReviewer(db, email);
      console.log(`disabled ${name}`);
      return;
    }
    case "list": {
      const accounts = await listReviewers(db, new Date());
      for (const account of accounts) {
        const state =
          account.state === "locked"
            ? ` (locked until ${account.lockedUntil?.toISOString()})`
            : account.state === "disabled"
              ? " (disabled)"
              : "";
        console.log(`${account.name} <${account.email}>${state}`);
      }
      if (accounts.length === 0)
        console.log("no reviewers yet: pnpm reviewers add <email> <name…>");
      return;
    }
    default:
      throw new Error(USAGE);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "reviewers: failed");
  process.exitCode = 1;
});
