import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { latestUpdated } from "../updated";

test("the latest of several dates", () => {
  expect(latestUpdated("2026-12-06", "2026-12-10", "2026-11-30")).toBe("2026-12-10");
});

test("a date that is not yyyy-mm-dd is refused", () => {
  expect(() => latestUpdated("2026-12-6")).toThrow();
});

const featuresDir = join(__dirname, "../../features");
const dataFiles = readdirSync(featuresDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    const dir = join(featuresDir, entry.name, "data");
    try {
      return readdirSync(dir)
        .filter((name) => name.endsWith(".ts") && name !== "types.ts")
        .map((name) => join(dir, name));
    } catch {
      return [];
    }
  });

test("there are content data modules to check", () => {
  expect(dataFiles.length).toBeGreaterThan(10);
});

test.each(dataFiles.map((file) => [file.slice(featuresDir.length + 1), file]))(
  "%s exports an UPDATED date",
  (_name, file) => {
    expect(readFileSync(file, "utf8")).toMatch(/export const UPDATED = "\d{4}-\d{2}-\d{2}";/);
  },
);
