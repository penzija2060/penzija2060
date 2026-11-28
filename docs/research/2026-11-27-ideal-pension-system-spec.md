# Ideal Pension System Architecture & Economic Specification

## 1. Core Architectural Philosophy & Problem Statement

### 1.1 The Fundamental Critique of Pay-As-You-Go (PAYG)
* **Accounting Identity:** A pure PAYG system relies on the identity:
  $$\text{Workers} \times \text{Average Wage} \times \text{Contribution Rate} = \text{Retirees} \times \text{Average Pension}$$
* **Aaron’s Condition ($n + g > r$):** A PAYG system is dynamically efficient only when labor force growth ($n$) plus real productivity/wage growth ($g$) exceeds the real return on invested capital ($r$). When populations shrink ($n < 0$) and real wages stagnate ($g \approx 0$), the implicit rate of return turns negative.
* **Political & Structural Failure Modes:** Unfunded PAYG promises create generational transfer risk, budget deficits covered by general taxation, inflation erosion of real benefits, and susceptibility to pre-election political ratchets.
* **The Transition ("Double-Payment") Wall:** Moving abruptly from PAYG to a fully funded system forces one transitional generation to fund current retirees' PAYG benefits while simultaneously saving into their own private accounts. Therefore, an ideal system must minimize PAYG to a targeted anti-poverty safety net while building the primary income-replacement engine around **individualized, funded capital accumulation**.

### 1.2 Design Goals (Wealth-Independent Resilience)
The system must succeed **without relying on national resource wealth** (such as sovereign oil surpluses) or extraordinary state infallibility:
1. **Individual Property Rights:** Contributions belong legally to the worker in segregated accounts, insulated from both demographic collapse and state treasury raids.
2. **Double Firewall (Title + Custody):** Assets must be held outside the government balance sheet by licensed, independent private custodians/fiduciaries (unlike state-managed provident funds where assets sit in non-tradable government bonds).
3. **Global Capital Diversification:** Decouple retirement returns from domestic demographic stagnation and local political risk through broad global equity and fixed-income exposure.
4. **Automatic Demographic & Solvency Stabilizers:** Remove election-cycle politics from retirement age adjustments and benefit indexation.

---

## 2. Best-Practice Blueprint (8-Country Synthesis)

| Source Country | Mechanism Borrowed | Core Problem Solved | Implementation Rule |
| :--- | :--- | :--- | :--- |
| **Australia** | **Superannuation (Segregated Private Custody)** & **Payday Super** | Treasury raids, unpaid contributions, and compounding drag from delayed employer deposits. | Legal private ownership in independent funds; mandatory contribution clearing on the exact day wages are paid. |
| **Chile** | **Individual Accounts**, **New-Entrant Fee Auctions**, & **Generational Defaults** | Captive-market fee extraction by private managers and poor retail fund selection. | Periodic blind fee tenders every 2 years assigning new workforce entrants to the lowest-fee provider; cohort-based default funds. |
| **Sweden** | **`AP7 Såfa` Low-Cost Passive Benchmark** & **Automatic Balancing ("Brake")** | Excessive active management fees and unfunded PAYG liability drift. | Ultra-low-cost passive index default competing directly against private funds; automatic mechanical balancing of any residual PAYG/notional liabilities. |
| **United Kingdom** | **`NEST` Target-Date Glide Paths** | Uniform conservative allocations penalizing young workers with decades of horizon. | Birth-cohort target-date funds automatically shifting from global equities in youth to bonds/inflation-linked assets near retirement. |
| **Singapore** | **CPF Partitioned Sub-Accounts** | Erosion of core retirement savings through multipurpose leakage. | Strict separation between core retirement preservation accounts and any supplemental housing/healthcare allowances. |
| **New Zealand** | **KiwiSaver Strict Early-Withdrawal Lock-In** | Populist legislative raids allowing blanket emergency withdrawals during crises. | Constitutional/statutory lock-in banning blanket withdrawals; early access restricted strictly to verified terminal illness or severe court-validated hardship. |
| **Denmark** | **Automatic Life-Expectancy Age Indexing** | Political procrastination as rising life expectancy stretches payouts too thin. | Statutory retirement/access age indexed mechanically every 5 years to national life expectancy (requiring a parliamentary supermajority to block rather than pass). |
| **The Netherlands** | **Collective Longevity Risk-Pooling** | Decumulation dilemma (retirees outliving lump sums or under-spending out of fear). | Collective risk-pooling at retirement where cohort mortality credits cross-subsidize long-lived retirees without high private annuity markups. |

---

## 3. System Architecture Layers (For Simulation & Modeling)

### Layer 0: Residual Poverty Floor (Pillar 0 / Means-Tested Safety Net)
* **Purpose:** Prevent old-age poverty for individuals with lifelong disabilities or severe career interruptions without distorting labor taxes.
* **Funding:** General taxation, strictly means-tested against accumulated private pension wealth (modeled on Australia's Age Pension).

### Layer 1: Mandatory Individual Funded Accounts (Core Income Replacement)
* **Ownership & Custody:** 100% legally titled to the individual worker; assets held in segregated custodial trusts outside state control.
* **Contribution Clearing:** Real-time payday clearing alongside payroll execution.
* **Fee Governance:**
  * Eliminate upfront contribution fees (`0%` entry load).
  * Cap ongoing total expense ratios near passive index levels (`0.05% – 0.25%` annually) enforced via **bi-annual new-entrant fee auctions** and a **low-cost passive public benchmark fund** (`AP7 Såfa` style).
* **Asset Allocation (Lifecycle Glide Path):**
  * **Ages 20–45 (Growth Phase):** High allocation (`80%–95%`) to globally diversified low-cost equity indices; low domestic sovereign bond concentration.
  * **Ages 45–60 (Transition Phase):** Gradual linear glide path shifting toward investment-grade bonds and inflation-protected securities.
  * **Ages 60+ (Preservation & Payout Phase):** Balanced defensive portfolio (`30%–40%` equities, `60%–70%` fixed income/inflation hedges) transitioning into collective longevity pooling.
* **Anti-Raid Lock-In:** Statutory prohibition on general early withdrawals; no forced purchase of below-market domestic government debt.

### Layer 2: Decumulation & Longevity Pooling
* **Mechanism:** At retirement age (indexed to life expectancy), accumulated individual balances transition into a **collective longevity pool** (Dutch/Danish model) or phased drawdown + deferred longevity insurance, converting individual capital into lifelong monthly income streams.

---

## 4. Case Study & Baseline Data: North Macedonia (2006–2026)

Use the following empirical parameters when modeling transitions, policy simulations, or comparative calculators against North Macedonia's existing two-pillar system:

### 4.1 Current Two-Pillar Structure
1. **First Pillar (*Prvi stolb* — PAYG, administered by PIOM/PDIF):**
   * **Total Mandatory Pension Contribution Rate:** Historically `18.0%` (2010–2018), `18.4%` (2019), `18.8%` (2020–early 2026), rising to `19.9%` in H2 2026.
   * **Split Allocation:** For dual-pillar members, `6.0%` of gross pensionable wage goes to the second pillar; the remainder (`12.8%` at an `18.8%` total rate) stays in the PAYG first pillar.
   * **PAYG Fiscal Deficit:** Reached `~54.4 billion MKD` (`~5.2%` of GDP) in 2025, covered by central budget transfers.
   * **Statutory Retirement Age:** `64` (men) / `62` (women) with minimum `15 years` of service.
2. **Second Pillar (*Vtor stolb* — Mandatory Funded Private Funds: KB Prvo, Sava, Triglav):**
   * **Aggregate Scale (Late 2026 MAPAS Data):** `217.43 billion MKD` (`~€3.53 billion`) across `643,996` members (`~13.5%+` of GDP).
   * **Fee Structure:** Dual-fee model comprising an upfront contribution deduction (`~1.70%` on each incoming monthly deposit) plus an ongoing monthly/annual asset management fee (`~0.03%/month` or `~0.36%/year` in recent caps, higher in earlier years) plus custody/supervisory costs.
   * **Structural Flaws Identified:**
     * Upfront contribution haircut reduces initial compounding principal.
     * Uniform, conservative asset allocation (`~60%–70%+` in domestic government bonds/fixed income) treats 25-year-olds and 60-year-olds identically, sacrificing multi-decade global equity compounding.
     * Vulnerability to legislative rate/cohort changes (e.g., 2019 adjustments shifting cohorts back to Pillar 1).

### 4.2 20-Year Comparative Simulation Benchmarks (2006–2026)
* **Individual Worker Baseline (Average Gross Wage Trajectory: ~24,000 MKD in 2006 to ~70,000 MKD in 2026; ~45,000 MKD 20-year average; 6% contribution = ~2,700 MKD/month; ~648,000 MKD total principal):**
  * **Current Baseline (`~3.5%` net annual return):** `~935,000 MKD` ending balance (`+287,000 MKD` gain).
  * **Moderate Reform (`~5.5%` net annual return):** `~1,160,000 MKD` ending balance (`+225,000 MKD` / `+24%` over baseline).
  * **Full Blueprint (`~7.5%` net annual return via fee compression + global equity glide path):** `~1,450,000 MKD` ending balance (`+515,000 MKD` / `+55%` over baseline).
* **System-Wide Aggregate Impact (Across 643,996 Members over 20 Years):**
  * **Actual Pool:** `217.43 billion MKD` (`~€3.53B`, average `~337,600 MKD` per member).
  * **Blueprint Pool (`+2.5%` to `+4.0%` net return spread):** `290 billion – 340 billion MKD` (`~€4.71B – €5.53B`).
  * **Net Additional Retirement Wealth Created:** `+72.6 billion to +122.6 billion MKD` (`+€1.18B to +€1.99B`) with zero increase in payroll tax rates.

---

## 5. Mathematical Formulas for Agent Implementation

### 5.1 Accumulation Phase (Monthly Compounding with Upfront & Ongoing Fees)
For monthly gross contribution $C_t$, upfront contribution fee $f_{\text{entry}}$, gross annual return $r_{\text{gross}}$, and annual ongoing expense ratio $f_{\text{aum}}$:

$$r_{\text{net}} = r_{\text{gross}} - f_{\text{aum}}$$

$$B_t = B_{t-1} \left(1 + \frac{r_{\text{net}}}{12}\right) + C_t (1 - f_{\text{entry}})$$

### 5.2 Lifecycle Equity Glide Path Function $w_{\text{eq}}(\text{age})$
A standard `NEST`-style cohort allocation curve for age $a$:

$$w_{\text{eq}}(a) = \begin{cases} 0.90 & \text{if } a \le 40 \\ 0.90 - 0.022 \times (a - 40) & \text{if } 40 < a < 65 \\ 0.35 & \text{if } a \ge 65 \end{cases}$$

$$w_{\text{bond}}(a) = 1 - w_{\text{eq}}(a)$$

### 5.3 Automatic Life-Expectancy Retirement Age Indexing
Given baseline retirement age $R_0$ and baseline remaining life expectancy at retirement $LE_0$:

$$R_t = R_0 + \alpha \cdot (LE_t - LE_0)$$

where $\alpha \in [0.67, 1.0]$ preserves a constant ratio of working years to expected retirement years (Denmark model).