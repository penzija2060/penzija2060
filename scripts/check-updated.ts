// Pre-commit: a staged change to a content data module must set its `UPDATED` to today.
import { execFileSync } from "node:child_process";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });

const pad = (value: number) => String(value).padStart(2, "0");
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const staged = git("diff", "--cached", "--name-only", "--diff-filter=AM")
  .split("\n")
  .filter((path) => /^src\/features\/[^/]+\/data\/(?!types\.ts$)[^/]+\.ts$/.test(path));

const failures = staged.flatMap((path) => {
  const match = /export const UPDATED = "([^"]*)"/.exec(git("show", `:${path}`));
  if (!match) return [`${path}: no \`export const UPDATED = "${today}";\``];
  if (match[1] !== today) return [`${path}: UPDATED is ${match[1]}, today is ${today}`];
  return [];
});

if (failures.length > 0) {
  console.error("Content modules changed without today's UPDATED date:");
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
