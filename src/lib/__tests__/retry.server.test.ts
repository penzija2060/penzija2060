import { retryRead } from "../retry.server";

describe("retryRead", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("returns the first successful result and logs each failure by name only", async () => {
    let calls = 0;
    const run = async () => {
      calls += 1;
      if (calls < 3)
        throw Object.assign(new Error("boom with secret@x.y"), {
          cause: new Error("fetch failed"),
        });
      return "ok";
    };
    await expect(retryRead("probe", run)).resolves.toBe("ok");
    expect(calls).toBe(3);
    const logged = (console.error as jest.Mock).mock.calls.map((c: unknown[]) => String(c[0]));
    expect(logged).toHaveLength(2);
    expect(logged[0]).toContain("probe: attempt 1/3 failed: Error; cause: Error fetch failed");
    expect(logged.join("\n")).not.toContain("secret@x.y");
  });

  it("rethrows the last error after three attempts", async () => {
    const run = jest.fn(async () => {
      throw new Error("down");
    });
    await expect(retryRead("probe", run)).rejects.toThrow("down");
    expect(run).toHaveBeenCalledTimes(3);
  });
});
