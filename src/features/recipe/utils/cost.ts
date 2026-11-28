import type { Comparison } from "@/features/calculator/model";

import type { Step, StepCost } from "../data/types";

// Which of the model's three derived costs a step is about. Steps 4 and 5 share the allocation,
// because the model changes both at once (the cost is the two steps together).
const COST_OF: Record<
  StepCost,
  keyof Pick<Comparison, "entryFeeCost" | "allocationCost" | "delayCost">
> = {
  entryFee: "entryFeeCost",
  allocation: "allocationCost",
  delay: "delayCost",
};

// What the step costs this visitor, in MKD saved by 64, with everything else held constant; `null`
// for a step the model has nothing to say about.
export function personalCost(step: Step, comparison: Comparison): number | null {
  return step.cost ? comparison[COST_OF[step.cost]] : null;
}
