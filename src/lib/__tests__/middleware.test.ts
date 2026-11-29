import type { MiddlewareFunction } from "expo-server";

import middleware, { unstable_settings } from "@/app/+middleware";

// The middleware reads `url` and `method` only. The real `ImmutableRequest` is a class with private
// fields, so a plain `Request` is cast once, here.
type Call = Parameters<MiddlewareFunction>[0];
const run = (path: string, method = "GET") =>
  middleware(new Request(`http://localhost${path}`, { method }) as unknown as Call);

// A 404 `Response`, or the test fails with what came back instead.
async function notFound(path: string, method = "GET") {
  const result = await run(path, method);
  if (!(result instanceof Response)) throw new Error(`${method} ${path} was not answered`);
  return result;
}

describe("a step address that is not one of the ten", () => {
  it("answers GET with a real 404: html, never cached, in the language of the address, no script", async () => {
    const response = await notFound("/recept/11");

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toMatch(/^text\/html/);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const html = await response.text();
    expect(html).toContain('<html lang="mk"');
    expect(html).not.toContain("<script");
  });

  it("answers in English under /en", async () => {
    const html = await (await notFound("/en/recept/11")).text();
    expect(html).toContain('<html lang="en"');
  });

  it("answers HEAD with the same status and headers and no body", async () => {
    const response = await notFound("/en/recept/0", "HEAD");

    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.body).toBeNull();
    expect(await response.text()).toBe("");
  });

  it.each(["/recept/abc", "/recept/01", "/en/recept/3a"])("answers %s", async (path) => {
    expect((await notFound(path)).status).toBe(404);
  });
});

describe("an address that goes on to the router", () => {
  it.each(["/recept/3", "/recept/1", "/en/recept/10/", "/en/recept/10", "/recept/10/"])(
    "lets %s through",
    async (path) => {
      expect(await run(path)).toBeUndefined();
    },
  );

  it("leaves the loader endpoint to the loader, which answers its own 404", async () => {
    expect(await run("/_expo/loaders/recept/11")).toBeUndefined();
    expect(await run("/_expo/loaders/en/recept/11")).toBeUndefined();
  });
});

describe("where it runs", () => {
  it("is limited to GET and HEAD on the two step routes", () => {
    expect(unstable_settings.matcher?.methods).toEqual(["GET", "HEAD"]);
    expect(unstable_settings.matcher?.patterns).toEqual(["/recept/[n]", "/en/recept/[n]"]);
  });
});
