import { publicSiteOrigin, siteOrigin } from "../origin.server";

// On EAS Hosting `expo-server`'s `origin()` is the request's `Origin` header, which a client picks.
// It answers here, and must never reach a public URL.
jest.mock("expo-server", () => ({
  ...jest.requireActual("expo-server"),
  origin: jest.fn(() => "https://runtime.evil.example"),
}));

const request = { url: "https://request.test/recept/3?x=1" };

describe("publicSiteOrigin", () => {
  it("prefers PUBLIC_ORIGIN to the request URL", () => {
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("uses the request URL's origin when PUBLIC_ORIGIN is not set", () => {
    expect(publicSiteOrigin(request, {})).toBe("https://request.test");
  });

  it("uses the request URL's origin when PUBLIC_ORIGIN is not an address, instead of failing", () => {
    expect(publicSiteOrigin(request, { publicOrigin: "penzija2060.expo.app" })).toBe(
      "https://request.test",
    );
    expect(publicSiteOrigin(request, { publicOrigin: "localhost:8081" })).toBe(
      "https://request.test",
    );
  });

  it("is undefined without a request and without PUBLIC_ORIGIN", () => {
    expect(publicSiteOrigin(undefined, {})).toBeUndefined();
    expect(publicSiteOrigin(undefined, { publicOrigin: "penzija2060.expo.app" })).toBeUndefined();
  });

  it("still knows PUBLIC_ORIGIN without a request", () => {
    expect(publicSiteOrigin(undefined, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("reduces PUBLIC_ORIGIN to a bare origin", () => {
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test/" })).toBe(
      "https://env.test",
    );
    expect(publicSiteOrigin(request, { publicOrigin: "http://localhost:8081/en/x?y=1" })).toBe(
      "http://localhost:8081",
    );
  });

  it("does not use the runtime's own origin(), which a client can set", () => {
    expect(publicSiteOrigin(request, {})).toBe("https://request.test");
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
    expect(publicSiteOrigin(undefined, {})).toBeUndefined();
  });

  it("never reads a header of the request: a client cannot pick the origin of public URLs", () => {
    const hostile = new Request("https://request.test/recept/3", {
      headers: { Origin: "https://evil.example" },
    });
    expect(publicSiteOrigin(hostile, {})).toBe("https://request.test");
    expect(publicSiteOrigin(hostile, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("reads PUBLIC_ORIGIN from the environment when no env is passed", () => {
    const saved = process.env.PUBLIC_ORIGIN;
    process.env.PUBLIC_ORIGIN = "https://from-process.test";
    try {
      expect(publicSiteOrigin(request)).toBe("https://from-process.test");
    } finally {
      if (saved === undefined) delete process.env.PUBLIC_ORIGIN;
      else process.env.PUBLIC_ORIGIN = saved;
    }
  });
});

describe("siteOrigin", () => {
  const post = new Request("https://request.test/api/pledge", { method: "POST" });

  it("is the same origin as publicSiteOrigin, for the links in emails", () => {
    for (const env of [
      {},
      { publicOrigin: "https://env.test" },
      { publicOrigin: "not an address" },
    ]) {
      expect(siteOrigin(post, env)).toBe(publicSiteOrigin(post, env));
    }
  });

  it("does not use the runtime's own origin() either", () => {
    expect(siteOrigin(post, {})).toBe("https://request.test");
  });

  it("prefers PUBLIC_ORIGIN, then the request's own origin", () => {
    expect(siteOrigin(post, { publicOrigin: "https://env.test" })).toBe("https://env.test");
    expect(siteOrigin(post, {})).toBe("https://request.test");
  });
});

describe("isOwnRequest", () => {
  const { isOwnRequest } = jest.requireActual(
    "../origin.server",
  ) as typeof import("../origin.server");
  const req = (url: string, headers: Record<string, string>) => ({
    url,
    headers: new Headers({ "x-penzija-2060": "1", ...headers }),
  });
  const env = { publicOrigin: "https://penzija2060--preview.expo.app" };

  it("accepts the request URL's own origin", () => {
    expect(isOwnRequest(req("https://a.test/api/x", { origin: "https://a.test" }), {})).toBe(true);
  });

  it("accepts the alias in the Host header when request.url names the deployment", () => {
    const r = req("https://penzija2060--7knnpgrqpj.expo.app/api/review", {
      origin: "https://penzija2060--preview.expo.app",
      host: "penzija2060--preview.expo.app",
    });
    expect(isOwnRequest(r, {})).toBe(true);
  });

  it("accepts PUBLIC_ORIGIN when the worker sees another URL", () => {
    const r = req("https://internal.worker.test/api/review", {
      origin: "https://penzija2060--preview.expo.app",
    });
    expect(isOwnRequest(r, env)).toBe(true);
  });

  it("refuses another site and a Host that does not match the Origin; no Origin at all is fine with our header", () => {
    expect(isOwnRequest(req("https://a.test/x", { origin: "https://evil.test" }), env)).toBe(false);
    expect(isOwnRequest(req("https://a.test/x", {}), env)).toBe(true);
    expect(
      isOwnRequest(req("https://a.test/x", { origin: "https://evil.test", host: "a.test" }), env),
    ).toBe(false);
  });
});

describe("isOwnRequest without the header", () => {
  const { isOwnRequest } = jest.requireActual(
    "../origin.server",
  ) as typeof import("../origin.server");
  it("refuses a request without our header even from our own origin, and accepts one with it and no Origin", () => {
    const h = (headers: Record<string, string>) => ({
      url: "https://a.test/x",
      headers: new Headers(headers),
    });
    expect(isOwnRequest(h({ origin: "https://a.test" }), {})).toBe(false);
    expect(isOwnRequest(h({}), {})).toBe(false);
    expect(isOwnRequest(h({ "x-penzija-2060": "1" }), {})).toBe(true);
  });
});
