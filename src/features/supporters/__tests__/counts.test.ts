import { nextNumber } from "../utils/counts";

test("the next number is one more than the last number ever assigned", () => {
  expect(nextNumber(0)).toBe(1);
  expect(nextNumber(1247)).toBe(1248);
});
