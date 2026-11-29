import {
  BLUEPRINT,
  CONTRIBUTION_RATE,
  PAYOUT_MONTHS,
  RETIREMENT_AGE,
  TODAY,
  TODAY_FEES_BLUEPRINT_ALLOCATION,
  TRANSFER_DELAY_MONTHS,
  type Scenario,
} from "./assumptions";

export type Inputs = { age: number; salary: number };

// Monthly pensions are in MKD; the three costs are balances at RETIREMENT_AGE in MKD.
export type Comparison = {
  today: number;
  blueprint: number;
  difference: number;
  entryFeeCost: number;
  allocationCost: number;
  delayCost: number;
};

export const DEFAULT_INPUTS: Readonly<Inputs> = { age: 30, salary: 72500 };

const MONTHS_PER_YEAR = 12;

// The limits of the form: spec section 8 (age 20-63), and a salary ceiling well above the sliders.
// The inputs' `min` and `max` read them too, so the form and the model never disagree.
export const AGE_MIN = 20;
export const AGE_MAX = RETIREMENT_AGE - 1;
export const SALARY_MIN = 0;
export const SALARY_MAX = 300000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// A value that is not a finite number falls back to its default; a finite number is clamped
// (age also rounded to a whole year). A numeric string is not a number: parse it first.
export function clampInputs(raw: { age?: unknown; salary?: unknown }): Inputs {
  const age = isFiniteNumber(raw.age)
    ? Math.round(clamp(raw.age, AGE_MIN, AGE_MAX))
    : DEFAULT_INPUTS.age;
  const salary = isFiniteNumber(raw.salary)
    ? clamp(raw.salary, SALARY_MIN, SALARY_MAX)
    : DEFAULT_INPUTS.salary;
  return { age, salary };
}

// The balance at RETIREMENT_AGE. Each month the balance grows at that month's return, then the
// contribution (net of the entry fee) is added. `delayMonths` holds each contribution back that
// long before it is invested, by discounting it at that month's return.
function simulate(inputs: Inputs, scenario: Scenario, delayMonths: number): number {
  const months = Math.max(0, Math.round((RETIREMENT_AGE - inputs.age) * MONTHS_PER_YEAR));
  const contribution = inputs.salary * CONTRIBUTION_RATE * (1 - scenario.entryFee);
  let balance = 0;
  for (let month = 0; month < months; month += 1) {
    const monthlyReturn =
      scenario.annualReturn(inputs.age + month / MONTHS_PER_YEAR) / MONTHS_PER_YEAR;
    const growth = 1 + monthlyReturn;
    balance = balance * growth + contribution * growth ** -delayMonths;
  }
  return balance;
}

export function simulateBalance(inputs: Inputs, scenario: Scenario): number {
  return simulate(inputs, scenario, 0);
}

// An illustrative monthly equivalent of the balance, not a forecast.
export function monthlyPension(balance: number): number {
  return balance / PAYOUT_MONTHS;
}

export function compare(inputs: Inputs): Comparison {
  const todayBalance = simulateBalance(inputs, TODAY);
  const today = monthlyPension(todayBalance);
  const blueprint = monthlyPension(simulateBalance(inputs, BLUEPRINT));
  const withoutEntryFee = simulateBalance(inputs, { ...TODAY, entryFee: 0 });
  const withBlueprintAllocation = simulateBalance(inputs, TODAY_FEES_BLUEPRINT_ALLOCATION);
  const withDelay = simulate(inputs, TODAY, TRANSFER_DELAY_MONTHS);
  return {
    today,
    blueprint,
    difference: blueprint - today,
    entryFeeCost: withoutEntryFee - todayBalance,
    allocationCost: withBlueprintAllocation - todayBalance,
    delayCost: todayBalance - withDelay,
  };
}

// The inputs that give the longest figures, and what they come to: what a place that shows the
// visitor's numbers has to be able to hold (see `Reserve`).
export const WIDEST_INPUTS: Readonly<Inputs> = { age: AGE_MIN, salary: SALARY_MAX };
export const WIDEST_COMPARISON: Readonly<Comparison> = compare(WIDEST_INPUTS);
