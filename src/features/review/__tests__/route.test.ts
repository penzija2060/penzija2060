import { StatusError } from "expo-server";

import { reviewRoute } from "../api.server";

const ORIGINAL_ENV = process.env;
const ORIGIN = "https://site.test";

const post = (origin: string | null = ORIGIN, own = true) =>
  new Request(`${ORIGIN}/api/review`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(own ? { "x-penzija-2060": "1" } : {}),
      ...(origin ? { origin } : {}),
    },
    body: JSON.stringify({ action: "logout" }),
  });

const stubEnv = (values: Record<string, string>) => {
  process.env = { ...values } as NodeJS.ProcessEnv;
};

afterEach(() => {
  process.env = ORIGINAL_ENV;
  jest.restoreAllMocks();
});

// The route's live wiring, before any database: what a deployment without one answers.
describe("reviewRoute", () => {
  it("answers a request from another site 403 in every state of the deployment", async () => {
    const deployments: Record<string, string>[] = [
      { NODE_ENV: "development" },
      { NODE_ENV: "production" },
      { NODE_ENV: "production", DATABASE_URL: "postgres://x:y@db.test/z" },
    ];
    for (const env of deployments) {
      stubEnv(env);
      for (const request of [post(ORIGIN, false), post("https://evil.test")]) {
        const response = await reviewRoute(request);
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ ok: false, error: "origin" });
      }
    }
  });

  it("is unavailable in sample mode (development without a database): there are no accounts, none are faked", async () => {
    stubEnv({ NODE_ENV: "development" });

    const response = await reviewRoute(post());

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: false, error: "unavailable" });
  });

  it("fails closed in production without its variables: a 503 from requireDb, not a login attempt", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    stubEnv({ NODE_ENV: "production" });

    const error = await reviewRoute(post()).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(StatusError);
    expect(error).toMatchObject({ status: 503 });
  });
});
