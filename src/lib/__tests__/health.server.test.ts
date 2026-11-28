import { succeedsWithin } from "../health.server";

test("true when the check succeeds in time", async () => {
  expect(await succeedsWithin(async () => 1, 50)).toBe(true);
});

test("false when the check fails, also when it fails synchronously", async () => {
  expect(await succeedsWithin(() => Promise.reject(new Error("down")), 50)).toBe(false);
  expect(
    await succeedsWithin(() => {
      throw new Error("down");
    }, 50),
  ).toBe(false);
});

test("false when the check hangs past the timeout", async () => {
  expect(await succeedsWithin(() => new Promise(() => undefined), 20)).toBe(false);
});
