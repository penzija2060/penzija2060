import { compare, DEFAULT_INPUTS } from "@/features/calculator/model";
import { must } from "@/test/must";

import { stepByNumber } from "../data/steps";
import { personalCost } from "../utils/cost";

const comparison = compare(DEFAULT_INPUTS);
const step = (n: number) => must(stepByNumber(n), `step ${n}`);

describe("personalCost", () => {
  it("is the entry-fee cost for the step that is about the entry fee", () => {
    expect(personalCost(step(3), comparison)).toBe(comparison.entryFeeCost);
  });

  it("is the allocation cost for both steps that are about the allocation", () => {
    expect(personalCost(step(4), comparison)).toBe(comparison.allocationCost);
    expect(personalCost(step(5), comparison)).toBe(comparison.allocationCost);
  });

  it("is the delay cost for the step that is about the transfer delay", () => {
    expect(personalCost(step(6), comparison)).toBe(comparison.delayCost);
  });

  it("is null for a step the model has no cost for", () => {
    expect(personalCost(step(1), comparison)).toBeNull();
    expect(personalCost(step(10), comparison)).toBeNull();
  });
});
