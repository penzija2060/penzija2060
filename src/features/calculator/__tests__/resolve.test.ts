import { DEFAULT_INPUTS } from "../model";
import { resolveInputs } from "../utils/params";

const url = { age: 45, salary: 90000 };
const stored = { age: 30, salary: 50000 };

test("a shared link wins over the visitor's stored inputs", () => {
  expect(resolveInputs({ url, stored })).toEqual(url);
});

test("without a link, the stored inputs apply", () => {
  expect(resolveInputs({ url: null, stored })).toEqual(stored);
});

test("with neither, the defaults apply", () => {
  expect(resolveInputs({ url: null, stored: null })).toEqual(DEFAULT_INPUTS);
});
