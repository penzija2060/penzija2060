import { htmlResponseInit } from "../../../api/htmlResponse";

const init = (status: number, headers: Record<string, string> = {}) =>
  htmlResponseInit({ status, headers: new Headers(headers) });

describe("htmlResponseInit (the Vercel entry's beforeHTMLResponse)", () => {
  it("caches a public page at the edge for an hour and varies it on Accept", () => {
    const { headers } = init(200);
    expect(headers.get("cache-control")).toBe(
      "public, max-age=0, s-maxage=3600, stale-while-revalidate=600",
    );
    expect(headers.get("vary")).toBe("Accept");
  });

  it("keeps a private page's no-store and still varies it on Accept", () => {
    const { headers } = init(200, { "cache-control": "no-store" });
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("vary")).toBe("Accept");
  });

  it("never caches an error page, and varies it on Accept", () => {
    const { headers } = init(404);
    expect(headers.has("cache-control")).toBe(false);
    expect(headers.get("vary")).toBe("Accept");
  });

  it("treats a missing status as 200", () => {
    const { headers } = htmlResponseInit({ headers: new Headers() });
    expect(headers.has("cache-control")).toBe(true);
  });
});
