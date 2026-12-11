import { UPDATED as CHANGELOG_UPDATED, CHANGELOG } from "@/features/about/data/changelog";
import { UPDATED as PRIVACY_UPDATED } from "@/features/about/data/privacy";
import {
  AGREEMENT,
  AGREEMENT_NOTE,
  UPDATED as AGREEMENT_UPDATED,
} from "@/features/allies/data/agreement";
import type { PublicEndorsement } from "@/features/allies/types";
import {
  ASSUMPTIONS,
  UPDATED as ASSUMPTIONS_UPDATED,
} from "@/features/calculator/data/assumptions";
import {
  examplesUpdated,
  UPDATED as EXAMPLES_UPDATED,
  workedExamples,
} from "@/features/calculator/data/examples";
import { PRESETS, UPDATED as PRESETS_UPDATED } from "@/features/calculator/data/presets";
import { compare, DEFAULT_INPUTS } from "@/features/calculator/model";
import { FAQ, faqAnswer, UPDATED as FAQ_UPDATED } from "@/features/faq/data/faq";
import {
  ENER_COMMENT_DEADLINE,
  ENER_DRAFT_DATE,
  ENER_SOURCE_ID,
  ORGANISATION_SLOTS,
  UPDATED as HOME_UPDATED,
} from "@/features/home/data/home";
import type { HomeCounts } from "@/features/home/types";
import { dataDates, dataStripSourceIds } from "@/features/home/utils/dataDates";
import { supporterLabel } from "@/features/home/utils/counts";
import { STEPS, UPDATED as STEPS_UPDATED } from "@/features/recipe/data/steps";
import type { Step } from "@/features/recipe/data/types";
import { personalCost } from "@/features/recipe/utils/cost";
import { LAW_NOTE, LAW_STEPS } from "@/features/roadmap/data/law";
import { UPDATED as SEED_UPDATED } from "@/features/roadmap/data/seed";
import type { RoadmapItem } from "@/features/roadmap/types";
import { statusLabel } from "@/features/roadmap/utils/status";
import { sourceById, SOURCES, UPDATED as SOURCES_UPDATED } from "@/features/sources/data/sources";
import { sortSources } from "@/features/sources/utils/order";
import { MPS_SOURCE_ID, sourceUsage } from "@/features/sources/utils/usage";
import { MP_LETTER, UPDATED as LETTER_UPDATED } from "@/features/mps/data/letter";
import type { MpRow } from "@/features/mps/types";
import { mpsCsvHref } from "@/features/mps/utils/csvFile";
import { lastLetter, onRecord, tally } from "@/features/mps/utils/tally";
import { formatDate, formatNumberIn, years } from "@/i18n/format";
import type { Language } from "@/i18n/languages";
import { compareText } from "@/lib/compareText";
import { PRATENICI_OFFICES, PRATENICI_OFFICES_DATE } from "@/lib/links";
import { latestUpdated } from "@/lib/updated";
import { displayHost } from "@/lib/webAddress";

import { citer, frontMatter, heading, htmlUrl, link, mdUrl, table, translator } from "./helpers";

export type MdContext = { language: Language; origin: string };

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const numbered = (items: string[]) =>
  items.map((item, index) => `${index + 1}. ${item}`).join("\n");
const document = (parts: string[]) => `${parts.filter((part) => part !== "").join("\n\n")}\n`;
const withMarks = (text: string, marks: string) => (marks === "" ? text : `${text} ${marks}`);

// The page and where it is, through the same `frontMatter` for every renderer.
function opening(path: string, title: string, updated: string, { language, origin }: MdContext) {
  return frontMatter({ title, path, language, origin, updated });
}

// ---------------------------------------------------------------------------------------------
// Pieces two pages share.

// The ten steps as the cards of the home page and the recipe: a link, its state, its sentence and
// the sources behind it.
function stepList(ctx: MdContext, cite: (ids: string[]) => string): string {
  const t = translator(ctx.language);
  return numbered(
    STEPS.map((step) => {
      const state = step.done ? t("home.stepDone") : t("home.stepNotYet");
      const title = link(
        step.title[ctx.language],
        mdUrl(`/recept/${step.n}`, ctx.language, ctx.origin),
      );
      return withMarks(
        `${title} (${state}). ${step.summary[ctx.language]}`,
        cite(step.summarySourceIds),
      );
    }),
  );
}

function stepsScore(language: Language): string {
  const taken = STEPS.filter((step) => step.done).length;
  return `${formatNumberIn(taken, language)}/${formatNumberIn(STEPS.length, language)} ${translator(language)("home.recipeScore")}`;
}

function demandLines(items: RoadmapItem[], language: Language): string {
  return bullets(
    items.map(
      (item) => `${item.title[language]} (${statusLabel("demand", item.status, language)})`,
    ),
  );
}

function demandsBlock(demands: RoadmapItem[], language: Language, level: 2 | 3): string {
  const t = translator(language);
  const lanes = [
    { lane: "now", title: t("home.nowTitle"), subtitle: t("home.nowSubtitle") },
    { lane: "later", title: t("home.laterTitle"), subtitle: t("home.laterSubtitle") },
  ] as const;
  return lanes
    .map(({ lane, title, subtitle }) =>
      [
        heading(level, title),
        subtitle,
        demandLines(
          demands.filter((item) => item.lane === lane),
          language,
        ),
      ].join("\n\n"),
    )
    .join("\n\n");
}

function examplesBlock(language: Language, level: 2 | 3, origin: string): string {
  const t = translator(language);
  const f = (value: number) => formatNumberIn(value, language);
  const cases = workedExamples().map(({ age, preset, comparison }) => {
    const label = t("calculator.examples.caseLabel", {
      age,
      salary: f(preset.salary),
      preset: preset.label[language].split(" ")[0],
    });
    const row = t("calculator.examples.row", {
      today: f(comparison.today),
      blueprint: f(comparison.blueprint),
      difference: f(comparison.difference),
    });
    return `**${label}**: ${row}`;
  });
  return [
    heading(level, t("calculator.examples.title")),
    bullets(cases),
    `${t("calculator.examples.note", { date: formatDate(examplesUpdated(), language) })} ${link(t("calculator.allAssumptions"), mdUrl("/presmetaj#pretpostavki", language, origin))}`,
  ].join("\n\n");
}

// ---------------------------------------------------------------------------------------------
// The pages.

export function homeMd(
  data: { counts: HomeCounts; demands: RoadmapItem[] },
  ctx: MdContext,
): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const { counts } = data;
  const { cite, section } = citer(language);

  const title = `${t("home.headlineSentence")} ${t("home.headlineDisplay")}`;
  const kicker = t("home.kicker", {
    date: formatDate(ENER_DRAFT_DATE, language),
    deadline: formatDate(ENER_COMMENT_DEADLINE, language),
  });

  const dates = dataDates(language);
  const shared = new Set(dates.map((entry) => entry.checkedOn));
  const names = dates.map((entry) =>
    shared.size === 1 ? entry.name : `${entry.name} (${formatDate(entry.checkedOn, language)})`,
  );
  const joined =
    names.length > 1
      ? `${names.slice(0, -1).join(", ")} ${t("common.and")} ${names.at(-1)}`
      : (names[0] ?? "");
  const [onlyDate] = [...shared];
  const dataLine =
    shared.size === 1 && onlyDate !== undefined
      ? t("home.dataChecked", { sources: joined, date: formatDate(onlyDate, language) })
      : t("home.dataSources", { sources: joined });

  const supporters = supporterLabel(counts.supporters, language);
  const organisations =
    counts.organisations >= 1
      ? t("home.organisations", { count: counts.organisations })
      : `${t("home.organisationsSlots", { count: ORGANISATION_SLOTS })} ${t("home.organisationsSlotsFor")}`;
  const stats = [
    `${supporters.value} ${supporters.label}`,
    organisations,
    `${t("home.mpsValue", { count: counts.mpsFor })} ${t("home.mpsLabel")}`,
  ];

  const next = formatNumberIn(counts.lastNumber + 1, language);
  const sentence = withMarks(dataLine, cite(dataStripSourceIds()));

  return document([
    opening("/", title, latestUpdated(HOME_UPDATED, STEPS_UPDATED, SEED_UPDATED), ctx),
    kicker,
    t("home.lead"),
    `${link(t("nav.calculator"), mdUrl("/presmetaj", language, origin))}: ${t("calculator.resultTitle")}.`,
    sentence,
    bullets(stats),
    heading(2, `${t("home.recipeTitle")} ${t("home.recipeTitleSecond")}`),
    t("home.recipeIntro"),
    stepsScore(language),
    stepList(ctx, cite),
    heading(2, t("home.demandsTitle")),
    t("home.demandsIntro"),
    demandsBlock(data.demands, language, 3),
    heading(2, t("home.alliesTitle")),
    t("home.alliesIntro"),
    bullets([
      `${supporters.value} ${t("home.alliesSupportersLabel")}. ${t("join.trust", { number: next })} ${htmlUrl("/", language, origin)}`,
      `${organisations}, ${counts.organisations >= 1 ? t("home.alliesOrganisationsText") : t("home.alliesSlotsText")}. ${link(t("home.alliesReadAgreement").replace(/\s*→$/, ""), mdUrl("/sojuznici", language, origin))}`,
      `${t("home.mpsValue", { count: counts.mpsFor })} ${t("home.alliesMpsLabel")} ${link(t("home.alliesTable").replace(/\s*→$/, ""), mdUrl("/pratenici", language, origin))}`,
    ]),
    heading(2, t("home.founder.title")),
    t("home.founder.text"),
    link(t("home.founder.cta"), mdUrl("/za-nas#osnovachka", language, origin)),
    link(t("faq.homeLink"), mdUrl("/prasanja", language, origin)),
    section(),
  ]);
}

export function calculatorMd(_input: undefined, ctx: MdContext): string {
  const { language } = ctx;
  const t = translator(language);
  const { cite, section } = citer(language);
  const assumptions = ASSUMPTIONS.map((assumption) =>
    assumption.sourceIds.length === 0
      ? `${assumption.text[language]} (${t("calculator.assumptionsNoSource")})`
      : withMarks(assumption.text[language], cite(assumption.sourceIds)),
  );
  const presets = PRESETS.map((preset) =>
    withMarks(
      `${preset.label[language]}${" "}${t("calculator.salaryUnit")}`,
      cite(preset.sourceIds),
    ),
  );

  return document([
    opening(
      "/presmetaj",
      t("calculator.title"),
      latestUpdated(ASSUMPTIONS_UPDATED, PRESETS_UPDATED, EXAMPLES_UPDATED),
      ctx,
    ),
    bullets([
      `${t("calculator.ageLabel")}: ${t("calculator.ageRange")}`,
      `${t("calculator.salaryLabel")}: ${t("calculator.salaryRange")}`,
    ]),
    link(t("calculator.fullCalculator"), htmlUrl("/presmetaj", language, ctx.origin)),
    examplesBlock(language, 2, ctx.origin),
    heading(2, t("calculator.assumptionsTitle")),
    t("calculator.assumptionsIntro"),
    bullets(assumptions),
    heading(3, t("calculator.presetsLabel")),
    bullets(presets),
    section(),
  ]);
}

export function recipeIndexMd(_input: undefined, ctx: MdContext): string {
  const { language } = ctx;
  const t = translator(language);
  const { cite, section } = citer(language);
  return document([
    opening("/recept", t("recipe.title"), STEPS_UPDATED, ctx),
    heading(2, `${t("home.recipeTitle")} ${t("home.recipeTitleSecond")}`),
    t("home.recipeIntro"),
    stepsScore(language),
    stepList(ctx, cite),
    section(),
  ]);
}

export function stepMd(step: Step, ctx: MdContext): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const { cite, section } = citer(language);
  const { instead } = step;

  const state = step.done ? t("recipe.done") : t("recipe.notYet");
  const status = step.since
    ? `**${state}** · ${t("recipe.since", { year: step.since })}`
    : `**${state}**`;

  const facts = table(
    step.facts.map((fact) => [
      fact.label[language],
      withMarks(fact.value[language], cite(fact.sourceIds)),
    ]),
  );

  // The card on the page shows the cost for the calculator's defaults (or a shared link's inputs,
  // which a twin never has).
  const comparison = compare(DEFAULT_INPUTS);
  const cost = personalCost(step, comparison);
  const costBlock =
    step.cost === undefined || cost === null || cost <= 0
      ? ""
      : [
          heading(2, t("recipe.costTitle")),
          `≈ ${t("common.denars", { value: formatNumberIn(cost, language) })} ${t(`recipe.cost.${step.cost}`)}`,
          t("recipe.costInputs", {
            age: years(DEFAULT_INPUTS.age, language),
            salary: t("common.denars", { value: formatNumberIn(DEFAULT_INPUTS.salary, language) }),
          }),
          t("recipe.costNote"),
          link(t("recipe.costChange"), htmlUrl("/presmetaj", language, origin)),
        ].join("\n\n");

  const countries = bullets(
    instead.countries.map((country) => `**${country.name[language]}**: ${country.what[language]}`),
  );

  return document([
    opening(
      `/recept/${step.n}`,
      step.title[language],
      latestUpdated(STEPS_UPDATED, SOURCES_UPDATED),
      ctx,
    ),
    step.definition[language],
    `${t("recipe.crumb", { n: step.n })} · ${status}`,
    heading(2, t("recipe.factsTitle")),
    facts,
    heading(2, t("recipe.whyTitle")),
    step.why[language],
    costBlock,
    heading(2, t("recipe.insteadTitle")),
    withMarks(instead.rule[language], cite(instead.sourceIds)),
    countries,
    `${t("recipe.draftLabel")}: **${t(`recipe.draftStatus.${instead.draftStatus}`)}**. ${instead.draftNote[language]}`,
    link(t("recipe.all"), mdUrl("/recept", language, origin)),
    section(),
  ]);
}

export function pathMd(
  data: { milestones: RoadmapItem[]; demands: RoadmapItem[]; updatedAt: string | null },
  ctx: MdContext,
): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const { cite, section } = citer(language);

  const milestone = (item: RoadmapItem) => {
    const parts = [
      `**${item.title[language]}** (${statusLabel("milestone", item.status, language)}). ${item.text[language]}`,
    ];
    if (item.target !== undefined && item.progress !== undefined) {
      parts.push(
        t("path.progress", {
          progress: formatNumberIn(item.progress, language),
          target: formatNumberIn(item.target, language),
        }) + ".",
      );
    }
    if (item.date)
      parts.push(`${t("path.milestoneDate", { date: formatDate(item.date, language) })}.`);
    if (item.sourceUrl) parts.push(`${displayHost(item.sourceUrl)}: ${item.sourceUrl}`);
    return parts.join(" ");
  };
  const lanes = [
    { lane: "now", title: t("path.nowTitle"), subtitle: t("path.nowSubtitle") },
    { lane: "later", title: t("path.laterTitle"), subtitle: t("path.laterSubtitle") },
  ] as const;

  const ener = sourceById(ENER_SOURCE_ID);
  const doNow = [
    `${link(t("path.doNowJoin"), htmlUrl("/patot", language, origin))}`,
    link(t("path.doNowMp"), mdUrl("/pratenici", language, origin)),
    link(t("path.doNowShare"), mdUrl("/recept", language, origin)),
    ...(ener ? [link(t("path.doNowComment"), ener.url)] : []),
  ];

  return document([
    opening(
      "/patot",
      t("path.title"),
      latestUpdated(SEED_UPDATED, ...(data.updatedAt ? [data.updatedAt.slice(0, 10)] : [])),
      ctx,
    ),
    t("path.intro"),
    ...lanes.flatMap(({ lane, title, subtitle }) => [
      heading(2, title),
      subtitle,
      bullets(data.milestones.filter((item) => item.lane === lane).map(milestone)),
    ]),
    heading(2, t("path.demandsTitle")),
    demandsBlock(data.demands, language, 3),
    heading(2, t("path.lawTitle")),
    numbered(
      LAW_STEPS.map((step) =>
        withMarks(
          `${step.articles[language]}: **${step.title[language]}**, ${step.text[language]}`,
          cite(step.sourceIds),
        ),
      ),
    ),
    LAW_NOTE[language],
    heading(2, t("path.doNowTitle")),
    bullets(doNow),
    section(),
  ]);
}

export function faqMd(_input: undefined, ctx: MdContext): string {
  const { language } = ctx;
  const t = translator(language);
  const { cite, section } = citer(language);
  return document([
    opening(
      "/prasanja",
      t("faq.title"),
      latestUpdated(FAQ_UPDATED, SOURCES_UPDATED, EXAMPLES_UPDATED),
      ctx,
    ),
    t("faq.lead"),
    ...FAQ.flatMap((entry) => [
      heading(2, entry.question[language]),
      faqAnswer(entry, language),
      entry.id === "kolku-gubam" ? examplesBlock(language, 3, ctx.origin) : "",
      entry.sourceIds.length > 0 ? `${t("common.sources")}: ${cite(entry.sourceIds)}` : "",
    ]),
    section(),
  ]);
}

const endorsementLine = (item: PublicEndorsement, language: Language, signed: boolean) => {
  const t = translator(language);
  const head = [
    item.title,
    signed ? t("allies.signedOn", { date: formatDate(item.signedAt, language) }) : undefined,
  ]
    .filter((part) => part !== undefined)
    .join(" · ");
  return [
    `**${item.name}**${head ? `, ${head}` : ""}`,
    item.quote ? t("allies.quote", { text: item.quote }) : undefined,
    item.website,
  ]
    .filter((part) => part !== undefined)
    .join(". ");
};

export function alliesMd(
  data: { organisations: PublicEndorsement[]; experts: PublicEndorsement[] },
  ctx: MdContext,
): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const open = Math.max(0, ORGANISATION_SLOTS - data.organisations.length);
  return document([
    opening("/sojuznici", t("allies.title"), AGREEMENT_UPDATED, ctx),
    t("allies.intro"),
    heading(2, t("allies.agreementTitle")),
    numbered(AGREEMENT.map((sentence) => sentence[language])),
    AGREEMENT_NOTE[language],
    `${link(t("allies.signOrg"), htmlUrl("/sojuznici", language, origin))} · ${t("allies.signExpert")}. ${t("allies.verification")}`,
    heading(2, t("allies.orgsTitle")),
    open > 0 ? t("allies.orgsSlots") : "",
    data.organisations.length > 0
      ? bullets(data.organisations.map((item) => endorsementLine(item, language, false)))
      : "",
    heading(2, t("allies.expertsTitle")),
    data.experts.length > 0
      ? bullets(data.experts.map((item) => endorsementLine(item, language, true)))
      : "",
  ]);
}

const POSITION_LABEL = {
  for: "mps.position.for",
  against: "mps.position.against",
  partial: "mps.position.partial",
  no_reply: "mps.position.noReply",
} as const;

export function mpsMd(rows: MpRow[], ctx: MdContext): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const counts = tally(rows);
  const answered = onRecord(counts);
  const letterSentAt = lastLetter(rows);
  const f = (value: number) => formatNumberIn(value, language);

  const groups = new Map<string, MpRow[]>();
  for (const row of rows) groups.set(row.party, [...(groups.get(row.party) ?? []), row]);
  const parties = [...groups.keys()].sort(compareText);

  const line = (row: MpRow): string[] => [
    row.name,
    row.constituency,
    row.email ?? t("mps.noEmail"),
    t(POSITION_LABEL[row.position]),
    row.position === "no_reply" ? "" : row.date ? formatDate(row.date, language) : "",
    row.position === "no_reply"
      ? row.letterSentAt
        ? t("mps.letterSource", { date: formatDate(row.letterSentAt, language) })
        : ""
      : (row.sourceUrl ?? ""),
  ];

  const subject = MP_LETTER.subject[language];
  const body = MP_LETTER.body[language];
  const addresses = sourceById(MPS_SOURCE_ID);
  const { cite, section } = citer(language);

  return document([
    opening("/pratenici", t("mps.title"), LETTER_UPDATED, ctx),
    t("mps.intro"),
    bullets([
      `${f(counts.for)} ${t("mps.tally.for")}`,
      `${f(counts.against)} ${t("mps.tally.against")}`,
      `${f(counts.partial)} ${t("mps.tally.partial")}`,
      `${f(counts.noReply)} ${t("mps.tally.noReply")}${letterSentAt ? ` (${t("mps.letterSent", { date: formatDate(letterSentAt, language) })})` : ""}`,
    ]),
    answered > 0 ? t("mps.onRecord", { count: answered }) : t("mps.noneYet"),
    letterSentAt === undefined ? t("mps.noLetterYet") : "",
    ...parties.flatMap((party) => {
      const group = groups.get(party) ?? [];
      return [
        heading(2, party),
        t("mps.groupCount", { count: group.length }),
        table(group.map(line), [
          t("mps.columns.name"),
          t("mps.columns.constituency"),
          t("mps.columns.email"),
          t("mps.columns.position"),
          t("mps.columns.date"),
          t("common.source"),
        ]),
      ];
    }),
    addresses
      ? `${t("mps.addressesFrom", { date: formatDate(addresses.checkedOn, language) })}${cite([MPS_SOURCE_ID])}`
      : "",
    link(t("mps.download"), `${origin}${mpsCsvHref(null)}`),
    heading(2, t("mps.askTitle")),
    t("mps.askIntro", { date: formatDate(PRATENICI_OFFICES_DATE, language) }),
    link(t("mps.findYourMp"), PRATENICI_OFFICES[language]),
    heading(3, t("mps.letterTitle")),
    `\`\`\`text\n${subject}\n\n${body}\n\`\`\``,
    section(),
  ]);
}

export function aboutMd(
  input: { contactEmail?: string | null; repositoryUrl?: string | null } | undefined,
  ctx: MdContext,
): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const email = input?.contactEmail ?? null;
  const repository = input?.repositoryUrl ?? null;
  const newestFirst = [...CHANGELOG].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  );

  return document([
    opening("/za-nas", t("about.title"), CHANGELOG_UPDATED, ctx),
    t("about.lead"),
    link(t("faq.homeLink"), mdUrl("/prasanja", language, origin)),
    heading(2, t("about.fundingTitle")),
    `**${t("about.fundingAmount")}**. ${t("about.fundingText")}`,
    heading(2, t("about.emailTitle")),
    t("about.emailText"),
    heading(2, t("about.changelogTitle")),
    t("about.changelogIntro"),
    bullets(
      newestFirst.map(
        (entry) => `**${formatDate(entry.date, language)}**: ${entry.text[language]}`,
      ),
    ),
    heading(2, t("about.founderTitle")),
    t("about.founderText"),
    email ? `${t("about.founderCta")}: ${email}` : "",
    heading(2, t("about.licenceTitle")),
    t("about.licenceText"),
    repository ? link(t("about.repository"), repository) : "",
    heading(2, t("about.mistakeTitle")),
    email ? `${t("about.mistakeText")} ${email}` : t("about.contact"),
  ]);
}

export function sourcesMd(_input: undefined, ctx: MdContext): string {
  const { language, origin } = ctx;
  const t = translator(language);
  const sources = sortSources(SOURCES, language);
  return document([
    opening("/izvori", t("sources.title"), SOURCES_UPDATED, ctx),
    t("sources.intro"),
    t("sources.count", { count: sources.length }),
    ...sources.flatMap((source) => {
      const usage = sourceUsage(source.id);
      return [
        heading(2, source.title[language]),
        bullets([
          `${t("sources.publisher")}: ${source.publisher}`,
          `${t("sources.address")}: ${source.url}`,
          t("sources.checkedOn", { date: formatDate(source.checkedOn, language) }),
          ...(usage.length > 0
            ? [
                `${t("sources.usedOn")}: ${usage
                  .map(({ href, label }) => link(label[language], mdUrl(href, language, origin)))
                  .join(", ")}`,
              ]
            : []),
        ]),
      ];
    }),
  ]);
}

const STORED = [
  "email",
  "hmac",
  "consent",
  "language",
  "source",
  "timestamps",
  "number",
  "tokens",
] as const;
const ENDORSEMENTS = [
  "name",
  "role",
  "website",
  "quote",
  "contact",
  "consent",
  "review",
  "timestamps",
] as const;
const ENDORSEMENT_RETENTION = ["pending", "rejected", "approved"] as const;
const RETENTION = ["pending", "confirmed", "deleted", "rateLimit", "review"] as const;

export function privacyMd(_input: undefined, ctx: MdContext): string {
  const { language, origin } = ctx;
  const t = translator(language);
  return document([
    opening("/privatnost", t("privacy.title"), PRIVACY_UPDATED, ctx),
    t("privacy.intro"),
    heading(2, t("privacy.storedTitle")),
    t("privacy.storedIntro"),
    bullets(STORED.map((key) => t(`privacy.stored.${key}`))),
    t("privacy.storedNever"),
    t("privacy.mpAddresses"),
    heading(2, t("privacy.endorsementsTitle")),
    t("privacy.endorsementsIntro"),
    bullets(ENDORSEMENTS.map((key) => t(`privacy.endorsements.${key}`))),
    t("privacy.endorsementsPublic"),
    bullets(ENDORSEMENT_RETENTION.map((key) => t(`privacy.endorsementsRetention.${key}`))),
    heading(2, t("privacy.whereTitle")),
    t("privacy.whereText"),
    heading(2, t("privacy.rateLimitTitle")),
    t("privacy.rateLimitText"),
    heading(2, t("privacy.retentionTitle")),
    bullets(RETENTION.map((key) => t(`privacy.retention.${key}`))),
    heading(2, t("privacy.deletionTitle")),
    t("privacy.deletionText"),
    heading(2, t("privacy.noTrackingTitle")),
    t("privacy.noTrackingText"),
    heading(2, t("privacy.mpsTitle")),
    t("privacy.mpsText"),
    link(t("privacy.mpsLink"), mdUrl("/pratenici", language, origin)),
    heading(2, t("privacy.contactTitle")),
    t("privacy.contactText"),
    link(t("nav.about"), mdUrl("/za-nas", language, origin)),
  ]);
}
