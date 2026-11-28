import { DEFAULT_INPUTS } from "../model";
import {
  inputsFromParams,
  inputsFromSearchParams,
  paramsFromInputs,
  shareHref,
} from "../utils/params";

test("reads age and salary from the query", () => {
  expect(inputsFromParams({ vozrast: "45", plata: "90000" })).toEqual({ age: 45, salary: 90000 });
});

test("is null when neither parameter is present", () => {
  expect(inputsFromParams({})).toBeNull();
  expect(inputsFromParams({ vozrast: "", plata: "" })).toBeNull();
  expect(inputsFromParams({ foo: "1" })).toBeNull();
});

test("an array is not a valid value, so the defaults apply", () => {
  expect(inputsFromParams({ vozrast: ["1", "2"] })).toEqual(DEFAULT_INPUTS);
});

test("a missing or unreadable half falls back to its default, a finite number is clamped", () => {
  expect(inputsFromParams({ vozrast: "45" })).toEqual({ age: 45, salary: DEFAULT_INPUTS.salary });
  expect(inputsFromParams({ plata: "90000" })).toEqual({ age: DEFAULT_INPUTS.age, salary: 90000 });
  expect(inputsFromParams({ vozrast: "abc", plata: "90000" })).toEqual({
    age: DEFAULT_INPUTS.age,
    salary: 90000,
  });
  expect(inputsFromParams({ vozrast: "99", plata: "1e9" })).toEqual({ age: 63, salary: 300000 });
  expect(inputsFromParams({ vozrast: "19.6", plata: "-5" })).toEqual({ age: 20, salary: 0 });
});

test("zero salary is a value, not an absent one", () => {
  expect(inputsFromParams({ plata: "0" })).toEqual({ age: DEFAULT_INPUTS.age, salary: 0 });
});

test("writes the inputs as a query string", () => {
  expect(paramsFromInputs({ age: 45, salary: 90000 })).toBe("vozrast=45&plata=90000");
});

test("a written query reads back to the same inputs", () => {
  const inputs = { age: 51, salary: 34570 };
  const query = new URLSearchParams(paramsFromInputs(inputs));
  expect(inputsFromParams(Object.fromEntries(query))).toEqual(inputs);
});

test("reads the inputs from a parsed address, a repeated parameter is invalid", () => {
  expect(inputsFromSearchParams(new URLSearchParams("vozrast=45&plata=90000"))).toEqual({
    age: 45,
    salary: 90000,
  });
  expect(inputsFromSearchParams(new URLSearchParams(""))).toBeNull();
  expect(inputsFromSearchParams(new URLSearchParams("vozrast=1&vozrast=2"))).toEqual(
    DEFAULT_INPUTS,
  );
});

test("a share link keeps the language and carries the inputs", () => {
  const inputs = { age: 45, salary: 90000 };
  expect(shareHref(inputs, "mk")).toBe("/presmetaj?vozrast=45&plata=90000");
  expect(shareHref(inputs, "en")).toBe("/en/presmetaj?vozrast=45&plata=90000");
});
