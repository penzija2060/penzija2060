import type { LocalizedText } from "@/i18n/languages";

// The Article 71 procedure as five cards on /patot: how 10,000 voters propose a law. The article
// numbers are those of the Law on Referendum and Other Forms of Direct Expression of Citizens
// (Official Gazette 81/2005, registry id law-referendum-2005); the constitutional basis is
// Article 71 (constitution-wipolex). Open item 7 of the spec: whether the law was amended after
// 2005, and which body keeps the voter register today, is checked before these go public.
export type LawStep = {
  articles: LocalizedText;
  title: LocalizedText;
  text: LocalizedText;
  sourceIds: string[];
};

const t = (mk: string, en: string): LocalizedText => ({ mk, en });

export const LAW_STEPS: LawStep[] = [
  {
    articles: t("чл. 66", "Art. 66"),
    title: t("100 граѓани ја поднесуваат иницијативата", "100 citizens submit the initiative"),
    text: t("до претседателот на Собранието", "to the Speaker of the Assembly"),
    sourceIds: ["law-referendum-2005", "constitution-wipolex"],
  },
  {
    articles: t("чл. 67–68", "Art. 67–68"),
    title: t(
      "Проверка во 3 дена, потоа 20 дена подготовка",
      "A check within 3 days, then 20 days of preparation",
    ),
    text: t(
      "органот што го води избирачкиот список ги подготвува списоците",
      "the body that keeps the voter register prepares the lists",
    ),
    sourceIds: ["law-referendum-2005", "constitution-wipolex"],
  },
  {
    articles: t("чл. 70–71", "Art. 70–71"),
    title: t("10.000 потписи, лично, во 3 месеци", "10,000 signatures, in person, within 3 months"),
    text: t(
      "пред службено лице, со ЕМБГ, на пропишан образец",
      "before an official, with the personal ID number, on the prescribed form",
    ),
    sourceIds: ["law-referendum-2005", "constitution-wipolex"],
  },
  {
    articles: t("чл. 72", "Art. 72"),
    title: t("Предавање во 3 дена", "Handed in within 3 days"),
    text: t("по крајот на собирањето", "after the collection ends"),
    sourceIds: ["law-referendum-2005", "constitution-wipolex"],
  },
  {
    articles: t("чл. 73", "Art. 73"),
    title: t("Собранието одлучува во 30 дена", "The Assembly decides within 30 days"),
    text: t(
      "и ги известува граѓаните преку медиумите",
      "and informs the citizens through the media",
    ),
    sourceIds: ["law-referendum-2005", "constitution-wipolex"],
  },
];

// The caption under the cards: the legal basis and the check that is still open.
export const LAW_NOTE: LocalizedText = t(
  "Устав, чл. 71 (10.000 избирачи можат да предложат закон) · Закон за референдум и други облици на непосредно изјаснување на граѓаните, Сл. весник 81/2005, чл. 66–73. Дали законот е менуван потоа и кој орган денес го води избирачкиот список се проверува пред објава.",
  "Constitution, Art. 71 (10,000 voters may propose a law) · Law on Referendum and Other Forms of Direct Expression of Citizens, Official Gazette 81/2005, Art. 66–73. Whether the law was amended since, and which body keeps the voter register today, is checked before publication.",
);
