// Adds the members' official addresses to data/mps.csv from the Assembly's open data:
//   pnpm mps:fetch
// Reads the CKAN record (package_show?id=pratenici-2024-2028), takes the JSON resource it lists
// (the file's address changes every night, so the record is read each time) and joins it to the
// file by `UserId`. The file keeps its own `party` and `constituency` and its order; only `Email`
// is taken. Prints what changed. Writes NOTHING unless every invariant holds (a failed one prints
// the row and exits 1 with the file untouched): 120 members, unique ids, every id of the file
// matched and no unknown one, every address a plain `name@sobranie.mk` with nothing around it, the
// resource's format JSON. The pattern is deliberately narrow: an address outside the Assembly's
// published shape is a conversation with the maintainer, not a wider pattern. Refresh routine in
// data/mps.sources.md: `pnpm mps:fetch`, review the diff, `pnpm mps:import`.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RECORD = "https://opendata.sobranie.mk/api/3/action/package_show?id=pratenici-2024-2028";
const FILE = join(process.cwd(), "data/mps.csv");
const SEATS = 120;
const EMAIL = /^[A-Za-z0-9.-]+@sobranie\.mk$/;
const OURS = ["id", "name", "party", "constituency"];

type Mine = { id: string; name: string; party: string; constituency: string; email: string };

function fail(message: string): never {
  throw new Error(message);
}

// The file as it is: no quoting, no byte-order mark, LF; four columns or the five with `email`.
function readOurs(text: string): Mine[] {
  const [head = "", ...lines] = text.split("\n");
  const header = head.split(",");
  if (header.join(",") !== OURS.join(",") && header.join(",") !== [...OURS, "email"].join(",")) {
    fail(`data/mps.csv: unexpected header "${head}"`);
  }
  return lines
    .filter((line) => line !== "")
    .map((line, index) => {
      if (line.includes('"') || line.includes("\r")) {
        fail(`data/mps.csv: line ${index + 2} has a quote or a CR: ${line}`);
      }
      const [id = "", name = "", party = "", constituency = "", email = ""] = line.split(",");
      if (line.split(",").length !== header.length)
        fail(`data/mps.csv: line ${index + 2}: ${line}`);
      return { id, name, party, constituency, email };
    });
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) fail(`${url}: HTTP ${response.status}`);
  return response.json();
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

async function main() {
  const ours = readOurs(readFileSync(FILE, "utf8"));

  const record = await getJson(RECORD);
  const resources = isRecord(record) && isRecord(record.result) ? record.result.resources : null;
  const resource = Array.isArray(resources) ? resources[0] : null;
  if (!isRecord(resource) || typeof resource.url !== "string") {
    fail("the CKAN record has no resources[0].url");
  }
  if (String(resource.format).toUpperCase() !== "JSON") {
    fail(`resources[0].format is "${String(resource.format)}", not JSON`);
  }
  const members = await getJson(resource.url);
  if (!Array.isArray(members)) fail("the resource is not a JSON array");
  if (members.length !== SEATS) fail(`the resource has ${members.length} members, not ${SEATS}`);

  const emails = new Map<string, string>();
  for (const member of members) {
    if (!isRecord(member)) fail(`a member is not an object: ${JSON.stringify(member)}`);
    const { UserId: id, Email: email } = member;
    if (typeof id !== "string" || id === "")
      fail(`a member has no UserId: ${JSON.stringify(member)}`);
    if (emails.has(id)) fail(`UserId ${id} is in the resource twice`);
    if (typeof email !== "string" || !EMAIL.test(email)) {
      fail(
        `UserId ${id} (${String(member.FullName)}): Email is not name@sobranie.mk: ${JSON.stringify(email)}`,
      );
    }
    emails.set(id, email);
  }

  if (ours.length !== SEATS) fail(`data/mps.csv has ${ours.length} rows, not ${SEATS}`);
  const mine = new Set(ours.map((row) => row.id));
  for (const row of ours) {
    if (!emails.has(row.id)) fail(`${row.id} (${row.name}) is not in the resource`);
  }
  for (const id of emails.keys()) {
    if (!mine.has(id)) fail(`UserId ${id} of the resource is not in data/mps.csv`);
  }

  let added = 0;
  let changed = 0;
  const joined = ours.map((row) => {
    const email = emails.get(row.id) ?? fail(`unreachable: ${row.id}`);
    if (row.email === "") added += 1;
    else if (row.email !== email) {
      changed += 1;
      console.log(`changed: ${row.name}: ${row.email} -> ${email}`);
    }
    return { ...row, email };
  });

  const lines = [
    [...OURS, "email"],
    ...joined.map((r) => [r.id, r.name, r.party, r.constituency, r.email]),
  ];
  for (const cells of lines) {
    if (cells.some((cell) => /[",\r\n]/.test(cell)))
      fail(`a cell cannot be written plainly: ${cells.join("|")}`);
  }
  writeFileSync(FILE, `${lines.map((cells) => cells.join(",")).join("\n")}\n`);

  console.log(`mps-fetch: ${joined.length} of ${SEATS} with an address (${resource.url})`);
  console.log(`  added ${added}, changed ${changed}, unchanged ${joined.length - added - changed}`);
}

main().catch((error: unknown) => {
  console.error(`mps-fetch: ${error instanceof Error ? error.message : String(error)}`);
  console.error("mps-fetch: nothing was written");
  process.exitCode = 1;
});
