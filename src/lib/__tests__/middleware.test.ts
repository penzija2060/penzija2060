import type { MiddlewareFunction } from "expo-server";

import { shouldRunMiddleware } from "expo-server/build/utils/middleware";

import middleware, { unstable_settings } from "@/app/+middleware";

// The middleware reads `url` and `method` only. The real `ImmutableRequest` is a class with private
// fields, so a plain `Request` is cast once, here.
type Call = Parameters<MiddlewareFunction>[0];
const run = (path: string, method = "GET", accept?: string) =>
  middleware(
    new Request(`http://localhost${path}`, {
      method,
      headers: accept === undefined ? {} : { accept },
    }) as unknown as Call,
  );

// What came back, as a `Response`, or the test fails with what came back instead.
async function answered(path: string, accept?: string) {
  const result = await run(path, "GET", accept);
  if (!(result instanceof Response)) throw new Error(`GET ${path} was not answered`);
  return result;
}

// Expo's own decision whether the middleware runs for a request (the function the server calls),
// with this module's matcher.
const matches = (pathname: string, method = "GET") =>
  shouldRunMiddleware(new Request(`http://localhost${pathname}`, { method }), {
    default: middleware,
    unstable_settings,
  });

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

describe("the Markdown twin", () => {
  it("answers /recept/3.md with Markdown, cached at the edge, varying on Accept", async () => {
    const response = await answered("/recept/3.md");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toMatch(/^text\/markdown/);
    expect(response.headers.get("Cache-Control")).toBe("public, s-maxage=3600");
    expect(response.headers.get("Vary")).toBe("Accept");
    expect(await response.text()).toMatch(/^# /);
  });

  it("answers the page's own address when Accept prefers Markdown", async () => {
    const response = await answered("/recept/3", "text/markdown");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toMatch(/^text\/markdown/);
    expect(response.headers.get("Vary")).toBe("Accept");
  });

  it("leaves a browser that lists HTML first to the page", async () => {
    expect(await run("/recept/3", "GET", "text/html,text/markdown;q=0.9")).toBeUndefined();
  });

  it("never negotiates a private page", async () => {
    expect(await run("/pregled", "GET", "text/markdown")).toBeUndefined();
    expect(await run("/en/potvrdi", "GET", "text/markdown")).toBeUndefined();
  });

  it("links the English pages in the English home twin", async () => {
    expect(await (await answered("/en/index.md")).text()).toContain("/en/recept/");
  });

  it("answers HEAD with the headers and no body", async () => {
    const result = await run("/patot.md", "HEAD");
    if (!(result instanceof Response)) throw new Error("HEAD /patot.md was not answered");
    expect(result.status).toBe(200);
    expect(result.headers.get("Vary")).toBe("Accept");
    expect(result.body).toBeNull();
  });

  it.each([
    "/recept/11.md",
    "/recept/abc.md",
    "/recept/0.md",
    "/recept/3.md/",
    "/pregled.md",
    "/en/pregled.md",
    "/api/health.md",
    "/a/b/c.md",
    "/.md",
  ])("answers %s with a plain-text 404", async (path) => {
    expect(matches(path)).toBe(true);
    const response = await answered(path);

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toMatch(/^text\/plain/);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Vary")).toBe("Accept");
    expect(await response.text()).toBe("Not found\n");
  });
});

describe("where it runs", () => {
  it("is limited to GET and HEAD", () => {
    expect(unstable_settings.matcher?.methods).toEqual(["GET", "HEAD"]);
    expect(matches("/recept/3.md", "HEAD")).toBe(true);
    expect(matches("/recept/3.md", "POST")).toBe(false);
  });

  it.each([
    "/",
    "/en",
    "/presmetaj",
    "/en/prasanja",
    "/recept",
    "/recept/3",
    "/recept/11",
    "/en/recept/abc",
    "/en/recept/10/",
    "/privatnost",
    "/recept/3.md",
    "/en/index.md",
    "/pregled.md",
    "/api/health.md",
    "/a/b/c.md",
    "/recept/3.md/",
  ])("runs for %s", (path) => {
    expect(matches(path)).toBe(true);
  });

  it.each(["/pregled", "/en/potvrdi", "/api/health", "/api/csv/pratenici", "/robots.txt"])(
    "does not run for %s",
    (path) => {
      expect(matches(path)).toBe(false);
    },
  );
});
