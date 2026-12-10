import { handleMpsCsv } from "../csv.server";

const ORIGINAL_ENV = process.env;
const get = (query = "") =>
  handleMpsCsv(new Request(`https://site.test/api/csv/pratenici${query}`));
// `Response.text()` decodes UTF-8 and drops a leading byte-order mark; the file must have it.
const textOf = async (response: Response) =>
  new TextDecoder("utf-8", { ignoreBOM: true }).decode(await response.arrayBuffer());

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("GET /api/csv/pratenici without a database", () => {
  it("serves the made-up members in sample mode, with the byte-order mark and the header", async () => {
    process.env = { NODE_ENV: "development" } as NodeJS.ProcessEnv;

    const text = await textOf(await get());

    expect(text.startsWith("﻿name,group,constituency,email,position,date,source\r\n")).toBe(true);
    expect(text).toContain(
      "Име Презиме 1,Партија А,ИЕ 1,,за,2026-01-20,https://primer.example/izjava-1",
    );
    // The one who has not answered has no date and no source.
    expect(text).toContain("Име Презиме 4,Партија Б,ИЕ 4,,без одговор,,\r\n");
  });

  it("filters the sample rows by party, too", async () => {
    process.env = { NODE_ENV: "development" } as NodeJS.ProcessEnv;

    const text = await textOf(await get(`?partija=${encodeURIComponent("Партија Б")}`));

    expect(text).toContain("Име Презиме 2");
    expect(text).not.toContain("Име Презиме 1,");
  });

  it("fails closed in production without a database: a 503, never sample rows", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    process.env = { NODE_ENV: "production" } as NodeJS.ProcessEnv;

    await expect(get()).rejects.toMatchObject({ status: 503 });
    consoleError.mockRestore();
  });
});
