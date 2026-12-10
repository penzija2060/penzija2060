import { StatusError } from "expo-server";

import { recipeLoader, stepLoader } from "../loader";

// A loader gets an immutable request; it reads `url` and nothing else.
const request = (path: string) => ({ url: `http://localhost:8081${path}` }) as never;

// What the loader throws for this `n`, which must be a StatusError.
async function failure(n: string | string[]): Promise<StatusError> {
  try {
    await stepLoader(request(`/recept/${n}`), { n });
  } catch (error) {
    if (error instanceof StatusError) return error;
    throw error;
  }
  throw new Error(`the loader accepted ${JSON.stringify(n)}`);
}

describe("stepLoader", () => {
  it("returns the step number and the language of the address", async () => {
    expect(await stepLoader(request("/recept/3"), { n: "3" })).toEqual({
      language: "mk",
      origin: "http://localhost:8081",
      n: 3,
      inputs: null,
      fromUrl: false,
    });
    expect(await stepLoader(request("/en/recept/10"), { n: "10" })).toMatchObject({
      language: "en",
      n: 10,
    });
  });

  it("carries the calculation of a shared link", async () => {
    const data = await stepLoader(request("/recept/3?vozrast=45&plata=90000"), { n: "3" });
    expect(data).toMatchObject({ inputs: { age: 45, salary: 90000 }, fromUrl: true });
  });

  it.each(["0", "11", "abc", "01", "3a", "", "-1"])("answers %p with a 404", async (n) => {
    const error = await failure(n);
    expect(error).toBeInstanceOf(StatusError);
    expect(error.status).toBe(404);
  });

  it("answers a repeated parameter with a 404 too", async () => {
    expect((await failure(["3", "4"])).status).toBe(404);
  });
});

describe("recipeLoader", () => {
  it("returns the language of the address", async () => {
    expect(await recipeLoader(request("/recept"), {})).toEqual({ language: "mk" });
    expect(await recipeLoader(request("/en/recept"), {})).toEqual({ language: "en" });
  });
});
