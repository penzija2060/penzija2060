import { clampInputs, compare, DEFAULT_INPUTS } from "../model";

// Reference values were computed independently (a Python replica of the formulas, 2026-11-28):
// default inputs -> today ~ 12,490, blueprint ~ 17,930, difference ~ 5,440; entryFeeCost ~ 41,700;
// allocationCost ~ 847,000; delayCost ~ 6,370.

test("defaults land near the reference values", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.today).toBeGreaterThan(11500);
  expect(c.today).toBeLessThan(13500);
  expect(c.blueprint).toBeGreaterThan(16500);
  expect(c.blueprint).toBeLessThan(19500);
  expect(c.difference).toBeCloseTo(c.blueprint - c.today, 6);
});

test("more salary, more pension; blueprint beats today at every age", () => {
  for (const age of [20, 30, 45, 55, 63]) {
    const a = compare({ age, salary: 50000 });
    const b = compare({ age, salary: 100000 });
    expect(b.today).toBeGreaterThan(a.today);
    expect(a.blueprint).toBeGreaterThan(a.today);
  }
});

test("non-numeric input defaults, out-of-range input clamps, zero salary is valid", () => {
  expect(clampInputs({ age: "abc", salary: NaN })).toEqual(DEFAULT_INPUTS);
  expect(clampInputs({ age: 70, salary: 1e9 })).toEqual({ age: 63, salary: 300000 });
  expect(clampInputs({ age: 19.6, salary: -5 })).toEqual({ age: 20, salary: 0 });
  expect(compare({ age: 30, salary: 0 })).toEqual(
    expect.objectContaining({ today: 0, blueprint: 0, entryFeeCost: 0 }),
  );
  for (const v of Object.values(compare({ age: 63, salary: 300000 }))) {
    expect(Number.isFinite(v)).toBe(true);
  }
});

test("entry fee cost matches the reference", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.entryFeeCost).toBeGreaterThan(38000);
  expect(c.entryFeeCost).toBeLessThan(46000);
});

test("allocation dominates, delay is small but positive", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.allocationCost).toBeGreaterThan(10 * c.entryFeeCost);
  expect(c.delayCost).toBeGreaterThan(4000);
  expect(c.delayCost).toBeLessThan(9000);
});

test("the default inputs give the pinned reference values", () => {
  // The model's exact outputs, verified independently (a Python replica of the formulas).
  const c = compare(DEFAULT_INPUTS);
  expect(c.today).toBeCloseTo(12490.41, 0);
  expect(c.blueprint).toBeCloseTo(17929.03, 0);
  expect(c.difference).toBeCloseTo(5438.62, 0);
  expect(c.entryFeeCost).toBeCloseTo(41689.76, 0);
  expect(c.allocationCost).toBeCloseTo(847244.29, 0);
  expect(c.delayCost).toBeCloseTo(6367.44, 0);
});
