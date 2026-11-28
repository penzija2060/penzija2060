// Every number the calculator rests on lives in this file, with where it comes from. Task 5's
// structured ASSUMPTIONS (the "Претпоставки и извори" list) refers to the same source ids:
//   mapas-q4-2025   MAPAS, the funds' allocation at 31.12.2025
//   mapas-ar-2024   MAPAS annual report 2024, the fee tables
//   spec-glide-path the ideal-pension spec, section 5.2 (equity glide path) and Layer 1 (fees)
//   dzr-piom-2024   State Audit Office (ДЗР), adverse opinion on PIOM 2024 (late transfers)
// Everything is in real terms (today's denars). The model never rounds; the UI does.
//
// A constant that carries no registry id below is the builder's own assumption (spec section 8)
// or a statutory value from docs/research/macedonia-facts.md; it is named as such in its comment.

// Share of gross salary that goes to the second pillar. Statutory: ZPIO Art. 120(1)
// (docs/research/macedonia-facts.md, item b). No registry id.
export const CONTRIBUTION_RATE = 0.06;

// The age the accumulation stops at. The statutory retirement age for men; women retire at 62
// (macedonia-facts.md, item d). The model uses 64 for everyone, as spec section 8 states.
// No registry id.
export const RETIREMENT_AGE = 64;

// Months the balance is spread over to give an illustrative monthly figure: about 16 years of
// pooled pay-out at 1% real (spec section 8). The builder's assumption, not a forecast.
// No registry id.
export const PAYOUT_MONTHS = 193;

// Months a contribution waits at the Pension Insurance Fund (PIOM) before it is invested:
// 2,592,918,000 MKD undistributed on 27 Feb 2026, about 2 months late on average.
// Source: dzr-piom-2024 (the delay is sourced to the State Audit Office, spec section 8).
export const TRANSFER_DELAY_MONTHS = 1.75;

// Expected annual returns in real terms, per asset class. These are the builder's assumptions,
// documented rather than sourced (spec section 8: "Return assumptions are the builder's to
// document, not to change silently").
//   domesticBonds  the funds' domestic government bonds. No registry id.
//   deposits       bank deposits. No registry id.
//   globalEquity   global equities, used by both today's foreign funds and the blueprint's equity
//                  share. The weights come from spec-glide-path; the 5.0% itself is the
//                  builder's assumption.
//   globalBonds    global bonds, the blueprint's non-equity share. Weights: spec-glide-path;
//                  the 1.5% is the builder's assumption.
export const REAL_RETURNS = {
  domesticBonds: 0.01,
  globalEquity: 0.05,
  globalBonds: 0.015,
  deposits: 0.005,
};

// A way of investing and paying for it. `annualReturn(age)` is the expected real return per year
// at that age, already net of the scenario's asset fee. `entryFee` is the share of each
// contribution taken before it is invested.
export type Scenario = {
  annualReturn(age: number): number;
  entryFee: number;
};

// Today's funds, the allocation: 65% domestic bonds, 30% foreign funds, 5% deposits.
// Source: mapas-q4-2025 (the allocation at 31.12.2025, rounded; domestic bonds are 63-65%).
const TODAY_WEIGHTS = { domesticBonds: 0.65, foreignFunds: 0.3, deposits: 0.05 };

// Today's asset fee: 0.030% a month of the balance, 0.36% a year. Source: mapas-ar-2024.
const TODAY_ASSET_FEE = 0.0036;

// Today's entry fee: 1.70% of each contribution (2025). Source: mapas-ar-2024.
const TODAY_ENTRY_FEE = 0.017;

// The blueprint's asset fee: 0.15% a year, the midpoint of the 0.05%-0.25% range the spec caps a
// low-cost passive fund at. Source: spec-glide-path (Layer 1, fee governance; spec section 8).
const BLUEPRINT_ASSET_FEE = 0.0015;

// The blueprint's entry fee: none (a 0% entry load). Source: spec-glide-path (Layer 1).
const BLUEPRINT_ENTRY_FEE = 0;

// The blueprint's equity glide path, spec section 5.2: 90% up to age 40, then down 2.2 points a
// year to 35% at 65, and 35% after. Source: spec-glide-path. The model stops at 64, so the last
// branch is only reached by a caller that asks beyond it.
const GLIDE_START_AGE = 40;
const GLIDE_END_AGE = 65;
const GLIDE_START_EQUITY_SHARE = 0.9;
const GLIDE_END_EQUITY_SHARE = 0.35;
const GLIDE_STEP_PER_YEAR = 0.022;

function equityShare(age: number): number {
  if (age <= GLIDE_START_AGE) return GLIDE_START_EQUITY_SHARE;
  if (age < GLIDE_END_AGE)
    return GLIDE_START_EQUITY_SHARE - GLIDE_STEP_PER_YEAR * (age - GLIDE_START_AGE);
  return GLIDE_END_EQUITY_SHARE;
}

// The blueprint's return before any asset fee: equities at globalEquity, the rest at globalBonds.
function blueprintGrossReturn(age: number): number {
  const equities = equityShare(age);
  return equities * REAL_RETURNS.globalEquity + (1 - equities) * REAL_RETURNS.globalBonds;
}

const TODAY_GROSS_RETURN =
  TODAY_WEIGHTS.domesticBonds * REAL_RETURNS.domesticBonds +
  TODAY_WEIGHTS.foreignFunds * REAL_RETURNS.globalEquity +
  TODAY_WEIGHTS.deposits * REAL_RETURNS.deposits;

// Today's rules: today's allocation, today's fees. Sources: mapas-q4-2025, mapas-ar-2024.
export const TODAY: Scenario = {
  annualReturn: () => TODAY_GROSS_RETURN - TODAY_ASSET_FEE,
  entryFee: TODAY_ENTRY_FEE,
};

// Пензија 2060: the lifecycle allocation and the low fees. Source: spec-glide-path.
export const BLUEPRINT: Scenario = {
  annualReturn: (age) => blueprintGrossReturn(age) - BLUEPRINT_ASSET_FEE,
  entryFee: BLUEPRINT_ENTRY_FEE,
};

// The blueprint's returns with today's fees: the control that separates what the allocation is
// worth from what the fees are worth. Sources: spec-glide-path (allocation), mapas-ar-2024 (fees).
export const TODAY_FEES_BLUEPRINT_ALLOCATION: Scenario = {
  annualReturn: (age) => blueprintGrossReturn(age) - TODAY_ASSET_FEE,
  entryFee: TODAY_ENTRY_FEE,
};
