import { origin } from "expo-server";

import { publicSiteOrigin } from "../origin.server";

jest.mock("expo-server", () => ({
  ...jest.requireActual("expo-server"),
  origin: jest.fn(),
}));

const request = { url: "https://request.test/recept/3?x=1" };

beforeEach(() => {
  jest.mocked(origin).mockReset();
  jest.mocked(origin).mockReturnValue(null);
});

describe("publicSiteOrigin", () => {
  it("prefers the runtime's origin", () => {
    jest.mocked(origin).mockReturnValue("https://runtime.test");
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test" })).toBe(
      "https://runtime.test",
    );
  });

  it("falls back to PUBLIC_ORIGIN where the runtime has no origin", () => {
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("falls back to PUBLIC_ORIGIN where the runtime cannot say (it throws)", () => {
    jest.mocked(origin).mockImplementation(() => {
      throw new Error("origin() is not supported");
    });
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("falls back to the request URL's origin when nothing is configured", () => {
    expect(publicSiteOrigin(request, {})).toBe("https://request.test");
  });

  it("is undefined without a request and without anything configured", () => {
    expect(publicSiteOrigin(undefined, {})).toBeUndefined();
  });

  it("still knows the configured origin without a request", () => {
    expect(publicSiteOrigin(undefined, { publicOrigin: "https://env.test" })).toBe(
      "https://env.test",
    );
  });

  it("reduces what was typed or sent to a bare origin", () => {
    expect(publicSiteOrigin(request, { publicOrigin: "https://env.test/" })).toBe(
      "https://env.test",
    );
    jest.mocked(origin).mockReturnValue("http://localhost:8081/recept/3");
    expect(publicSiteOrigin(request, {})).toBe("http://localhost:8081");
  });

  it("skips a value that is not an address instead of failing the page", () => {
    jest.mocked(origin).mockReturnValue("null");
    expect(publicSiteOrigin(request, { publicOrigin: "penzija2060.expo.app" })).toBe(
      "https://request.test",
    );
    expect(publicSiteOrigin(undefined, { publicOrigin: "penzija2060.expo.app" })).toBeUndefined();
  });

  it("reads PUBLIC_ORIGIN from the environment when no env is passed", () => {
    const saved = process.env.PUBLIC_ORIGIN;
    process.env.PUBLIC_ORIGIN = "https://from-process.test";
    try {
      expect(publicSiteOrigin(undefined)).toBe("https://from-process.test");
    } finally {
      if (saved === undefined) delete process.env.PUBLIC_ORIGIN;
      else process.env.PUBLIC_ORIGIN = saved;
    }
  });
});
