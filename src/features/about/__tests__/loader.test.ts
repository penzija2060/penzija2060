import type { ImmutableRequest } from "expo-server";

import { aboutLoader } from "../loader";

const ORIGINAL_ENV = process.env;

const stubEnv = (values: Record<string, string> = {}) => {
  process.env = { NODE_ENV: "development", ...values } as NodeJS.ProcessEnv;
};
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("aboutLoader", () => {
  it("has no address and no repository until they are configured, never a placeholder", async () => {
    stubEnv();
    expect(await aboutLoader(request("/za-nas"), {})).toEqual({
      language: "mk",
      contactEmail: null,
      repositoryUrl: null,
    });
  });

  it("treats an empty value as unset", async () => {
    stubEnv({ CONTACT_EMAIL: "  ", REPOSITORY_URL: "" });
    const data = await aboutLoader(request("/za-nas"), {});
    expect(data.contactEmail).toBeNull();
    expect(data.repositoryUrl).toBeNull();
  });

  it("carries the configured contact address and repository", async () => {
    stubEnv({
      CONTACT_EMAIL: "kontakt@primer.example",
      REPOSITORY_URL: "https://github.com/primer/penzija-2060",
    });
    const data = await aboutLoader(request("/za-nas"), {});
    expect(data.contactEmail).toBe("kontakt@primer.example");
    expect(data.repositoryUrl).toBe("https://github.com/primer/penzija-2060");
  });

  it("is in English under /en", async () => {
    stubEnv();
    expect((await aboutLoader(request("/en/za-nas"), {})).language).toBe("en");
  });

  it("answers in production without a database: the page is static", async () => {
    stubEnv({ NODE_ENV: "production", CONTACT_EMAIL: "kontakt@primer.example" });
    await expect(aboutLoader(request("/za-nas"), {})).resolves.toMatchObject({
      contactEmail: "kontakt@primer.example",
    });
  });

  it("carries nothing but the three public fields, as plain JSON", async () => {
    stubEnv({
      DATABASE_URL: "postgres://user:secret@db.example/penzija",
      RESEND_API_KEY: "re_secret",
      EMAIL_HMAC_KEY: "hmac-secret",
      RATE_LIMIT_SALT: "salt-secret",
      CONTACT_EMAIL: "kontakt@primer.example",
    });
    const data = await aboutLoader(request("/za-nas"), {});
    expect(Object.keys(data).sort()).toEqual(["contactEmail", "language", "repositoryUrl"]);
    expect(JSON.stringify(data)).not.toMatch(/secret/);
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });
});
