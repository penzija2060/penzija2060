import { formatNumber } from "@/i18n/format";
import { languages, type Language, type LocalizedText } from "@/i18n/languages";

import {
  BLUEPRINT_ASSET_FEE,
  BLUEPRINT_ENTRY_FEE,
  CONTRIBUTION_RATE,
  GLIDE_END_AGE,
  GLIDE_END_EQUITY_SHARE,
  GLIDE_START_AGE,
  GLIDE_START_EQUITY_SHARE,
  GLIDE_STEP_PER_YEAR,
  PAYOUT_MONTHS,
  REAL_RETURNS,
  RETIREMENT_AGE,
  TODAY,
  TODAY_ASSET_FEE,
  TODAY_ENTRY_FEE,
  TODAY_WEIGHTS,
  TRANSFER_DELAY_MONTHS,
} from "../assumptions";

// The "Претпоставки и извори" list: one entry per constant of the model, in both languages, with
// the registry ids that back it. The numbers come from the constants themselves, so the text can
// never drift from the model. An entry with no source id is the model's own assumption and says so.
export type Assumption = { id: string; text: LocalizedText; sourceIds: string[] };

const NBSP = " ";

// The funds' realised real return since 2006: about 2.3% a year (to 31.12.2025 per the MAPAS Q4-2025
// report; 2.27% to 30.09.2026 per the companies' MAPAS-based figures, reported by 360 степени).
// The comparison point for the model's return assumptions, not an input to them.
const HISTORICAL_REAL_RETURN = 0.023;

const num = (value: number, language: Language, digits = 0) =>
  formatNumber(value, languages[language].separators, digits);
const pct = (share: number, language: Language, digits = 1) =>
  `${num(share * 100, language, digits)}%`;

// Today's net real return, as the model computes it (the age does not matter for today's mix).
const TODAY_NET_RETURN = TODAY.annualReturn(RETIREMENT_AGE - 1);

const text = (build: (l: Language) => string): LocalizedText => ({
  mk: build("mk"),
  en: build("en"),
});

export const ASSUMPTIONS: Assumption[] = [
  {
    id: "contributionRate",
    text: text((l) =>
      l === "mk"
        ? `Придонес за вториот столб: ${pct(CONTRIBUTION_RATE, l, 0)} од бруто-платата (член 120 од Законот за пензиското и инвалидското осигурување).`
        : `Second-pillar contribution: ${pct(CONTRIBUTION_RATE, l, 0)} of gross pay (Article 120 of the Law on Pension and Disability Insurance).`,
    ),
    sourceIds: ["zpio-art-120"],
  },
  {
    id: "retirementAge",
    text: text((l) =>
      l === "mk"
        ? `Пресметката трае до ${RETIREMENT_AGE}${NBSP}години, законската старосна граница за мажи; жените се пензионираат на 62. Моделот користи ${RETIREMENT_AGE} за сите.`
        : `The calculation runs to age ${RETIREMENT_AGE}, the statutory retirement age for men; women retire at 62. The model uses ${RETIREMENT_AGE} for everyone.`,
    ),
    sourceIds: ["mtsp-system"],
  },
  {
    id: "payoutMonths",
    text: text((l) =>
      l === "mk"
        ? `Исплата: заштедата се дели на ${PAYOUT_MONTHS}${NBSP}месеци, околу 16${NBSP}години заеднички фонд за долговечност при 1% реален принос. Претпоставка на моделот (дизајн, дел 8), не прогноза; зад неа не стои таблица на смртност.`
        : `Pay-out: the balance is spread over ${PAYOUT_MONTHS}${NBSP}months, about 16${NBSP}years of pooled pay-out at a 1% real return. The model's assumption (design document, section 8), not a forecast; no life table stands behind it.`,
    ),
    sourceIds: ["spec-glide-path"],
  },
  {
    id: "transferDelayMonths",
    text: text((l) =>
      l === "mk"
        ? `Задоцнување на уплатите: секоја уплата чека ${num(TRANSFER_DELAY_MONTHS, l, 2)}${NBSP}месеци пред да биде инвестирана. ДЗР: 2.592.918.000${NBSP}ден. нераспределени на 27.02.2026, во просек околу два месеца доцнење; моделот зема нешто помалку.`
        : `Transfer delay: every contribution waits ${num(TRANSFER_DELAY_MONTHS, l, 2)}${NBSP}months before it is invested. State Audit Office: 2,592,918,000${NBSP}MKD undistributed on 27.02.2026, about two months late on average; the model takes a little less.`,
    ),
    sourceIds: ["dzr-piom-2024"],
  },
  {
    id: "realReturns",
    text: text((l) =>
      l === "mk"
        ? `Реални приноси над инфлација, годишно: домашни државни обврзници ${pct(REAL_RETURNS.domesticBonds, l)}, глобални акции ${pct(REAL_RETURNS.globalEquity, l)}, глобални обврзници ${pct(REAL_RETURNS.globalBonds, l)}, депозити ${pct(REAL_RETURNS.deposits, l)}. Претпоставки на моделот, не факти. За споредба: задолжителните фондови остварија околу ${pct(HISTORICAL_REAL_RETURN, l)} реално годишно од 2006 до 31.12.2025 (МАПАС); моделот за денешната структура дава околу ${pct(TODAY_NET_RETURN, l)} нето, конзервативно.`
        : `Real returns above inflation, per year: domestic government bonds ${pct(REAL_RETURNS.domesticBonds, l)}, global equities ${pct(REAL_RETURNS.globalEquity, l)}, global bonds ${pct(REAL_RETURNS.globalBonds, l)}, deposits ${pct(REAL_RETURNS.deposits, l)}. The model's assumptions, not facts. For comparison: the mandatory funds earned about ${pct(HISTORICAL_REAL_RETURN, l)} a year in real terms from 2006 to 31.12.2025 (MAPAS); the model gives today's mix about ${pct(TODAY_NET_RETURN, l)} net, on the conservative side.`,
    ),
    sourceIds: ["mapas-q4-2025", "360stepeni-2026-11-27"],
  },
  {
    id: "todayWeights",
    text: text((l) =>
      l === "mk"
        ? `Денес: ${pct(TODAY_WEIGHTS.domesticBonds, l, 0)} домашни државни обврзници, ${pct(TODAY_WEIGHTS.foreignFunds, l, 0)} странски фондови и акции, ${pct(TODAY_WEIGHTS.deposits, l, 0)} депозити. Заокружено од структурата на МАПАС: крај на 2024 — 64,93% домашни државни хартии, 25,70% странски инвестициски фондови, 3,29% странски акции, 2,02% домашни акции, 1,68% депозити; крај на 2025 — домашни обврзници 63–64% по фонд.`
        : `Today: ${pct(TODAY_WEIGHTS.domesticBonds, l, 0)} domestic government bonds, ${pct(TODAY_WEIGHTS.foreignFunds, l, 0)} foreign funds and equities, ${pct(TODAY_WEIGHTS.deposits, l, 0)} deposits. Rounded from MAPAS's structure: end of 2024, 64.93% domestic government securities, 25.70% foreign investment funds, 3.29% foreign equities, 2.02% domestic equities, 1.68% deposits; end of 2025, domestic bonds 63–64% per fund.`,
    ),
    sourceIds: ["mapas-ar-2024", "mapas-q4-2025"],
  },
  {
    id: "todayAssetFee",
    text: text((l) =>
      l === "mk"
        ? `Денешна провизија на средствата: ${pct(TODAY_ASSET_FEE / 12, l, 3)} месечно, ${pct(TODAY_ASSET_FEE, l, 2)} годишно (законскиот максимум од 2019, кој друштвата го наплаќаат во целост).`
        : `Today's asset fee: ${pct(TODAY_ASSET_FEE / 12, l, 3)} a month, ${pct(TODAY_ASSET_FEE, l, 2)} a year (the statutory cap since 2019, which the companies charge in full).`,
    ),
    sourceIds: ["mapas-ar-2024"],
  },
  {
    id: "todayEntryFee",
    text: text((l) =>
      l === "mk"
        ? `Денешна влезна провизија: ${pct(TODAY_ENTRY_FEE, l, 2)} од секоја уплата (2025).`
        : `Today's entry fee: ${pct(TODAY_ENTRY_FEE, l, 2)} of every contribution (2025).`,
    ),
    sourceIds: ["mapas-q4-2025"],
  },
  {
    id: "blueprintAssetFee",
    text: text((l) =>
      l === "mk"
        ? `Пензија 2060: провизија на средствата ${pct(BLUEPRINT_ASSET_FEE, l, 2)} годишно, средината на опсегот 0,05–0,25% што нацртот го поставува за евтин пасивен фонд.`
        : `Пензија 2060: an asset fee of ${pct(BLUEPRINT_ASSET_FEE, l, 2)} a year, the midpoint of the 0.05–0.25% range the blueprint sets for a low-cost passive fund.`,
    ),
    sourceIds: ["spec-glide-path", "blueprint-2026-11-27"],
  },
  {
    id: "blueprintEntryFee",
    text: text((l) =>
      l === "mk"
        ? `Пензија 2060: без влезна провизија (${pct(BLUEPRINT_ENTRY_FEE, l, 0)}).`
        : `Пензија 2060: no entry fee (${pct(BLUEPRINT_ENTRY_FEE, l, 0)}).`,
    ),
    sourceIds: ["spec-glide-path"],
  },
  {
    id: "glidePath",
    text: text((l) =>
      l === "mk"
        ? `Пензија 2060: ${pct(GLIDE_START_EQUITY_SHARE, l, 0)} акции до ${GLIDE_START_AGE}${NBSP}години, потоа −${num(GLIDE_STEP_PER_YEAR * 100, l, 1)} процентни поени годишно до ${pct(GLIDE_END_EQUITY_SHARE, l, 0)} на ${GLIDE_END_AGE} (крива по возраст од нацртот, дел 5.2).`
        : `Пензија 2060: ${pct(GLIDE_START_EQUITY_SHARE, l, 0)} equities to age ${GLIDE_START_AGE}, then −${num(GLIDE_STEP_PER_YEAR * 100, l, 1)} percentage points a year to ${pct(GLIDE_END_EQUITY_SHARE, l, 0)} at ${GLIDE_END_AGE} (the blueprint's glide path, section 5.2).`,
    ),
    sourceIds: ["spec-glide-path", "blueprint-2026-11-27"],
  },
  {
    id: "constantSalary",
    text: text((l) =>
      l === "mk"
        ? "Платата е константна во реални денари до пензија (конзервативно: без реален раст на платата). Пресметката е во денешни денари, со месечно вкаматување; првиот столб (ПИОМ) е ист во двата случаи и не е вклучен."
        : "The salary stays constant in real terms until retirement (conservative: no real wage growth). The calculation is in today's denars with monthly compounding; the first pillar (PIOM) is the same in both cases and is not included.",
    ),
    sourceIds: [],
  },
];

export const UPDATED = "2026-12-10";
