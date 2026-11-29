// Serves the production build (`pnpm export:web`) for `pnpm cls`, with a database behind it:
//   pnpm export:web && pnpm cls:serve [port]      (default 8081)
//   pnpm cls http://localhost:8081
// Same as `npx expo serve`, plus the preload of scripts/cls-db.ts, which stands in for Neon with
// in-memory sample data. The environment variables are made-up values, and mail is never sent:
// nothing in a measurement submits the join form.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const expo = createRequire(import.meta.url).resolve("expo/bin/cli");
const port = process.argv[2] ?? "8081";

const child = spawn(
  process.execPath,
  ["--import", "tsx", "--import", join(root, "scripts/cls-db.ts"), expo, "serve", "--port", port],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      // The host scripts/cls-db.ts answers for (`MOCK_HOST` there).
      DATABASE_URL: "postgres://cls:cls@cls-mock.invalid/cls",
      EMAIL_HMAC_KEY: "cls-measurement-only",
      RATE_LIMIT_SALT: "cls-measurement-only",
      RESEND_API_KEY: "cls-measurement-only",
      EMAIL_FROM: "Пензија 2060 <cls@cls-mock.invalid>",
      VIBER_URL: "https://invite.viber.com/cls-measurement-only",
    },
  },
);
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
