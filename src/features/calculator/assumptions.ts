// Every number the calculator rests on lives in this file, with where it comes from. The structured
// ASSUMPTIONS list (src/features/calculator/data/assumptions.ts, the "Претпоставки и извори" text)
// describes the same constants and cites the same registry ids (src/features/sources/data/sources.ts):
//   mapas-q4-2025   MAPAS quarterly report Q4 2025: the allocation at 31.12.2025 (domestic bonds
//                   63-64% per fund), the 2025 contribution fee (1.70%), returns since 2006
//   mapas-ar-2024   MAPAS annual report 2024: the fee tables (history to 2024, the 2.00% cap, the
//                   0.030%/month asset-fee cap since 2019), the end-2024 allocation, 17.16% of GDP
//   spec-glide-path the site's design spec (docs/superpowers/specs/2026-11-28-penzija-2060-design.md),
//                   section 8: the glide path (90% to 40, -2.2 pp a year to 35% at 65), the fees
//                   (0.15%, no entry fee), the pay-out (193 months) and the return assumptions. The
//                   glide path and the fee range originate in the ideal-pension blueprint
//                   (blueprint-2026-11-27, sections 5.2 and Layer 1), which the recipe cites.
//   dzr-piom-2024   State Audit Office (ДЗР), adverse opinion on PIOM 2024: 2,592,918,000 MKD
//                   undistributed on 27 Feb 2026, about two months late on average
//   zpio-art-120    the Law on Pension and Disability Insurance, Art. 120(1): 6% to the second pillar
//   mtsp-system     the Ministry's page on the system: retirement age 64/62, 15 years of service
// Everything is in real terms (today's denars). The model never rounds; the UI does.
//
// A constant that carries no registry id below is the builder's own modelling assumption (spec
// section 8), named as such in its comment; ASSUMPTIONS labels it the same way.

// Share of gross salary that goes to the second pillar. Statutory: ZPIO Art. 120(1)
// (docs/research/macedonia-facts.md, item b). Source: zpio-art-120.
export const CONTRIBUTION_RATE = 0.06;

// The age the accumulation stops at. The statutory retirement age for men; women retire at 62
// (macedonia-facts.md, item d). The model uses 64 for everyone, as spec section 8 states.
// Source: mtsp-system.
export const RETIREMENT_AGE = 64;

// Months the balance is spread over to give an illustrative monthly figure: about 16 years of
// pooled pay-out at 1% real (spec section 8). The builder's assumption, not a forecast; no life
// table is behind it. No registry id.
export const PAYOUT_MONTHS = 193;

// Months a contribution waits at the Pension Insurance Fund (PIOM) before it is invested:
// 2,592,918,000 MKD undistributed on 27 Feb 2026, about two months late on average; the model
// takes 1.75 months, a little under the audit's "about two months" (spec section 8).
// Source: dzr-piom-2024.
export const TRANSFER_DELAY_MONTHS = 1.75;

// Expected annual returns in real terms, per asset class. These are the builder's assumptions,
// documented rather than sourced (spec section 8: "Return assumptions are the builder's to
// document, not to change silently"). The comparison point ASSUMPTIONS cites is the funds'
// realised real return since 2006, about 2.3% a year (mapas-q4-2025); today's mix below nets a
// little less, which is the conservative side.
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
} as const;

// A way of investing and paying for it. `annualReturn(age)` is the expected real return per year
// at that age, already net of the scenario's asset fee. `entryFee` is the share of each
// contribution taken before it is invested.
export type Scenario = {
  annualReturn(age: number): number;
  entryFee: number;
};

// Today's funds, the allocation: 65% domestic bonds, 30% foreign funds, 5% deposits.
// Sources: mapas-q4-2025 for the end-2025 position (domestic bonds 63-64% per fund) and
// mapas-ar-2024 for the full end-2024 split these weights round (64.93% domestic government
// securities, 25.70% foreign investment funds, 3.29% foreign equities, 2.02% domestic equities,
// 1.68% deposits).
export const TODAY_WEIGHTS = { domesticBonds: 0.65, foreignFunds: 0.3, deposits: 0.05 };

// Today's asset fee: 0.030% a month of the balance, 0.36% a year, the statutory cap since 2019,
// charged in full. Source: mapas-ar-2024.
export const TODAY_ASSET_FEE = 0.0036;

// Today's entry fee: 1.70% of each contribution, the 2025 fee. Source: mapas-q4-2025 (the 2024
// annual report, mapas-ar-2024, shows 1.80% for 2024 and the 2.00% cap).
export const TODAY_ENTRY_FEE = 0.017;

// The blueprint's asset fee: 0.15% a year, the midpoint of the 0.05%-0.25% range the spec caps a
// low-cost passive fund at. Source: spec-glide-path (Layer 1, fee governance; spec section 8).
export const BLUEPRINT_ASSET_FEE = 0.0015;

// The blueprint's entry fee: none (a 0% entry load). Source: spec-glide-path (Layer 1).
export const BLUEPRINT_ENTRY_FEE = 0;

// The blueprint's equity glide path, spec section 5.2: 90% up to age 40, then down 2.2 points a
// year to 35% at 65, and 35% after. Source: spec-glide-path. The model stops at 64, so the last
// branch is only reached by a caller that asks beyond it.
export const GLIDE_START_AGE = 40;
export const GLIDE_END_AGE = 65;
export const GLIDE_START_EQUITY_SHARE = 0.9;
export const GLIDE_END_EQUITY_SHARE = 0.35;
export const GLIDE_STEP_PER_YEAR = 0.022;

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
// worth from what the fees are worth. Sources: spec-glide-path (allocation), mapas-ar-2024 (the
// asset fee), mapas-q4-2025 (the entry fee).
export const TODAY_FEES_BLUEPRINT_ALLOCATION: Scenario = {
  annualReturn: (age) => blueprintGrossReturn(age) - TODAY_ASSET_FEE,
  entryFee: TODAY_ENTRY_FEE,
};
