import type { LocalizedText } from "@/i18n/languages";

// The initial rows of `roadmap_items` (spec section 7): ten milestones and eleven demands, in two
// lanes. `upsertSeed` (Task 11) inserts by `key` and never overwrites a status, progress or date
// the review page has set since. Tones: none = oxblood; draft, partial, current = copper; here,
// done = teal; proposal, next, later = neutral.
export type Lane = "now" | "later";
export type MilestoneStatus = "done" | "current" | "next" | "later";
export type DemandStatus = "none" | "draft" | "partial" | "here" | "proposal";

type Common = {
  key: string;
  lane: Lane;
  order: number;
  title: LocalizedText;
  text: LocalizedText;
  // Registry ids behind the text; the seed script resolves them to the row's source URL.
  sourceIds: string[];
};

export type MilestoneSeed = Common & {
  kind: "milestone";
  status: MilestoneStatus;
  target?: number;
  progress?: number;
  date?: string;
};

export type DemandSeed = Common & { kind: "demand"; status: DemandStatus };

export type RoadmapSeedItem = MilestoneSeed | DemandSeed;

const t = (mk: string, en: string): LocalizedText => ({ mk, en });

const milestone = (
  order: number,
  lane: Lane,
  status: MilestoneStatus,
  title: LocalizedText,
  text: LocalizedText,
  sourceIds: string[] = [],
  target?: number,
): MilestoneSeed => ({
  key: `milestone-${order}`,
  kind: "milestone",
  lane,
  order,
  status,
  title,
  text,
  sourceIds,
  ...(target === undefined ? {} : { target, progress: 0 }),
});

const demand = (
  order: number,
  lane: Lane,
  status: DemandStatus,
  title: LocalizedText,
  text: LocalizedText,
  sourceIds: string[] = [],
): DemandSeed => ({
  key: `demand-${order}`,
  kind: "demand",
  lane,
  order,
  status,
  title,
  text,
  sourceIds,
});

export const ROADMAP_SEED: RoadmapSeedItem[] = [
  // Milestones, "now": winter 2026/27, while the laws are in the Assembly.
  milestone(
    1,
    "now",
    "current",
    t("Доказите на едно место", "The evidence in one place"),
    t(
      "Рецептот, калкулаторот, изворите: на една страница, со датум. Статусот се менува во „направено“ на денот на објавата.",
      "The recipe, the calculator, the sources: on one site, dated. The status turns to ‘done’ on launch day.",
    ),
  ),
  milestone(
    2,
    "now",
    "current",
    t("1.000\u00A0поддржувачи со број", "1,000\u00A0supporters with a number"),
    t(
      "Секој со свој број, потврден преку е-пошта. Следна цел: 10.000.",
      "Each with their own number, confirmed by email. Next target: 10,000.",
    ),
    [],
    1000,
  ),
  milestone(
    3,
    "now",
    "next",
    t("Коментар на нацрт-законот на ЕНЕР", "A comment on the ENER draft law"),
    t(
      "Нашите пет барања, со бројки, поднесени во јавната расправа. Рокот за коментари се проверува.",
      "Our five demands, with numbers, filed in the public consultation. The comment deadline is being checked.",
    ),
    ["ener-2026-11-10", "trn-2026-11-22"],
  ),
  milestone(
    4,
    "now",
    "next",
    t("10\u00A0организации го потпишаа договорот", "10\u00A0organisations signed the agreement"),
    t(
      "Прво: економисти, пензионерски здруженија, младински организации.",
      "First: economists, pensioners' associations, youth organisations.",
    ),
    [],
    10,
  ),
  milestone(
    5,
    "now",
    "next",
    t("61 од 120\u00A0пратеници се изјасниле", "61 of 120\u00A0MPs on record"),
    t(
      "Писмо до секој пратеник; одговорите јавни во табелата.",
      "A letter to every MP; the answers public in the table.",
    ),
    [],
    61,
  ),
  milestone(
    6,
    "now",
    "next",
    t("Петте барања влезени во законот", "The five demands in the law"),
    t(
      "Шест проценти во закон, уплата на денот на платата, лимит на провизиите, фондови по генерација и јавен калкулатор.",
      "Six percent in the law, payment on payday, a fee cap, funds by generation and a public calculator.",
    ),
  ),
  // Milestones, "later": 2027-2035, the window for reform.
  milestone(
    7,
    "later",
    "later",
    t("Основачка група и здружение", "A founding group and an association"),
    t(
      "Регистрирано здружение со јавни финансии, кога ќе има што да се регистрира.",
      "A registered association with public finances, once there is something to register.",
    ),
  ),
  milestone(
    8,
    "later",
    "later",
    t("Нацрт-закон „Пензија 2060“", "A draft law ‘Пензија 2060’"),
    t(
      "Со правници и економисти од сојузниците: правила наместо декрети, глобална диверзификација, старосна граница врзана за животниот век, фонд за долговечност.",
      "With lawyers and economists from among the allies: rules instead of decrees, global diversification, a retirement age tied to life expectancy, a longevity pool.",
    ),
  ),
  milestone(
    9,
    "later",
    "later",
    t(
      "Граѓанска иницијатива: 10.000\u00A0потписи",
      "A citizens' initiative: 10,000\u00A0signatures",
    ),
    t(
      "По член 71 од Уставот. Потписите се даваат лично, во рок од 3\u00A0месеци. Собранието одлучува во 30\u00A0дена.",
      "Under Article 71 of the Constitution. Signatures are given in person, within 3\u00A0months. The Assembly decides within 30\u00A0days.",
    ),
    ["constitution-wipolex", "law-referendum-2005"],
    10000,
  ),
  milestone(
    10,
    "later",
    "later",
    t(
      "Првите две генерации со полна пензија од двата столба",
      "The first two generations with a full pension from both pillars",
    ),
    t(
      "2030 и понатаму. Мерката за успех: заменска стапка, не ветувања.",
      "2030 and beyond. The measure of success: the replacement rate, not promises.",
    ),
    ["publikum-2026"],
  ),
  // Demands, "now": the five things the open laws can still take in.
  demand(
    1,
    "now",
    "draft",
    t(
      "6% фиксирани во закон, не во одлука на Влада",
      "6% fixed in law, not in a government decision",
    ),
    t(
      "Нацртот на ЕНЕР (текст од 10.11.2026, коментари до 10.12.2026) го брише членот 120; министерот вели дека стапката се пренесува во нов член 25-а од Законот за придонеси. Бараме процентот да остане фиксиран во закон.",
      "The ENER draft (text of 10.11.2026, comments until 10.12.2026) deletes Article 120; the minister says the rate moves to a new Article 25-a of the Law on Contributions. We ask that the percentage stay fixed in law.",
    ),
    ["zpio-art-120", "ener-2026-11-10", "trn-2026-11-22"],
  ),
  demand(
    2,
    "now",
    "draft",
    t("Уплата на денот на платата, не по два месеца", "Payment on payday, not two months later"),
    t(
      "Нацртот на ЕНЕР: УЈП префрла следниот работен ден, ПИОМ ги подмирува заостанатите во три месеци. ДЗР: околу два месеца доцнење денес.",
      "The ENER draft: the Public Revenue Office transfers the next working day; PIOM settles arrears within three months. State Audit Office: about two months late today.",
    ),
    ["ener-2026-11-10", "trn-2026-11-22", "dzr-piom-2024"],
  ),
  demand(
    3,
    "now",
    "partial",
    t(
      "Тврд лимит на провизиите, влезна провизија на нула",
      "A hard fee cap, the entry fee at zero",
    ),
    t(
      "Нацртите во Собранието (10.2026, пренесено од Фактор и Телма): пониски лимити, без бројка; влезната провизија останува.",
      "The Assembly drafts (10.2026, as reported by Faktor and Telma): lower caps, no figure; the entry fee stays.",
    ),
    ["faktor-2026-10-20", "telma-2026-10-16"],
  ),
  demand(
    4,
    "now",
    "draft",
    t(
      "Фондови по генерација: повеќе акции за младите",
      "Funds by generation: more equities for the young",
    ),
    t(
      "Министерот (15.09.2026) и нацртите во Собранието (10.2026): три фонда според возраст, преоден период две години.",
      "The minister (15.09.2026) and the Assembly drafts (10.2026): three funds by age, a two-year transition.",
    ),
    ["vecer-2026-09-15", "faktor-2026-10-20", "telma-2026-10-16"],
  ),
  demand(
    5,
    "now",
    "here",
    t(
      "Јавен пензиски калкулатор со отворени претпоставки",
      "A public pension calculator with open assumptions",
    ),
    t(
      "Овде, на оваа страница: моделот и претпоставките се отворени. Светска банка побара таков калкулатор во декември 2024.",
      "Here, on this site: the model and its assumptions are open. The World Bank asked for one in December 2024.",
    ),
    ["wb-pfr-2024"],
  ),
  // Demands, "later": the blueprint for 2030-2060, every one a proposal.
  demand(
    6,
    "later",
    "proposal",
    t(
      "ПИОМ како гарантиран минимум против сиромаштија",
      "PIOM as a guaranteed floor against poverty",
    ),
    t(
      "Првиот столб плаќа под кој никој не паѓа; замената на платата доаѓа од сметката.",
      "The first pillar pays a floor nobody falls below; wage replacement comes from the account.",
    ),
  ),
  demand(
    7,
    "later",
    "proposal",
    t(
      "Автоматски правила за придонеси и усогласување, без декрети",
      "Automatic rules for contributions and indexation, no decrees",
    ),
    t(
      "Индексација по формула со автоматски стабилизатор.",
      "Indexation by formula with an automatic stabiliser.",
    ),
  ),
  demand(
    8,
    "later",
    "proposal",
    t(
      "Аукции за најниска провизија, јавен пасивен фонд како репер",
      "Auctions for the lowest fee, a public passive fund as the benchmark",
    ),
    t(
      "Новите членови кај најевтиниот фонд, на секои две години.",
      "New members go to the cheapest fund, every two years.",
    ),
  ),
  demand(
    9,
    "later",
    "proposal",
    t(
      "Глобална диверзификација, лимит на домашни обврзници",
      "Global diversification, a cap on domestic bonds",
    ),
    t(
      "Светски индекси наместо две третини во домашен долг.",
      "World indices instead of two thirds in domestic debt.",
    ),
  ),
  demand(
    10,
    "later",
    "proposal",
    t("Старосна граница врзана за животниот век", "A retirement age tied to life expectancy"),
    t(
      "Данското правило: механички, однапред, исто за сите.",
      "The Danish rule: mechanical, announced ahead, the same for everyone.",
    ),
  ),
  demand(
    11,
    "later",
    "proposal",
    t(
      "Заеднички фонд за долговечност: доживотна исплата",
      "A collective longevity pool: a pension for life",
    ),
    t(
      "Холандскиот модел: ризикот од долг живот се дели во генерацијата.",
      "The Dutch model: the risk of a long life is shared within the cohort.",
    ),
  ),
];

export const UPDATED = "2026-12-10";
