import type { LocalizedText } from "@/i18n/languages";

// One entry per document the site cites. `url` is taken from the research record only
// (docs/research/*.md, the design spec, or a link printed in the saved source documents); where
// the record carries no deep link, the entry points at the publisher's site and the maintainer
// deepens it before launch. `checkedOn` is the date the research recorded.
export type Source = {
  id: string;
  title: LocalizedText;
  publisher: string;
  url: string;
  checkedOn: string;
};

const MAPAS_REPORTS =
  "https://mapas.mk/izveshtai-i-statistika/izveshtai-za-sostojbite-vo-kapitalno-finansiranoto-penzisko-osiguruvane/";

export const SOURCES: Source[] = [
  {
    id: "ujp-rates-2026",
    title: {
      mk: "Соопштение: стапки на придонесите од задолжително социјално осигурување од 1 јули 2026 (Сл. весник 148/2026)",
      en: "Notice: compulsory social-insurance contribution rates from 1 July 2026 (Official Gazette 148/2026)",
    },
    publisher: "Управа за јавни приходи",
    url: "https://ujp.gov.mk/mk/javnost/soopstenija/pogledni/731",
    checkedOn: "2026-11-27",
  },
  {
    id: "ujp-bases-2026",
    title: {
      mk: "Најниска и највисока основица за пресметка на придонеси за 2026 (референтна просечна плата 69.141 ден.)",
      en: "Lowest and highest contribution bases for 2026 (reference average wage 69,141 MKD)",
    },
    publisher: "Управа за јавни приходи",
    url: "https://ujp.gov.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "sso-wages-2026",
    title: {
      mk: "Просечна месечна бруто-плата по вработен, 2026 (МакСтат)",
      en: "Average monthly gross wage per employee, 2026 (MakStat)",
    },
    publisher: "Државен завод за статистика",
    url: "https://www.stat.gov.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "mapas-2026-11-26",
    title: {
      mk: "Состојба на задолжителните и доброволните пензиски фондови на 26.11.2026: членови и нето средства",
      en: "State of the mandatory and voluntary pension funds on 26.11.2026: members and net assets",
    },
    publisher: "МАПАС",
    url: "https://mapas.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "mapas-q4-2025",
    title: {
      mk: "Извештај за состојбите во капитално финансираното пензиско осигурување, четврти квартал 2025 (состојба на 31.12.2025)",
      en: "Report on the state of fully funded pension insurance, fourth quarter 2025 (as at 31.12.2025)",
    },
    publisher: "МАПАС",
    url: MAPAS_REPORTS,
    checkedOn: "2026-11-27",
  },
  {
    id: "mapas-ar-2024",
    title: {
      mk: "Годишен извештај за состојбите во капитално финансираното пензиско осигурување 2024 (табели за провизии 5.9–5.11)",
      en: "Annual report on the state of fully funded pension insurance 2024 (fee tables 5.9–5.11)",
    },
    publisher: "МАПАС",
    url: MAPAS_REPORTS,
    checkedOn: "2026-11-27",
  },
  {
    id: "financethink-ps61",
    title: {
      mk: "Policy Study бр. 61: пензискиот систем до 2070 — структурен дефицит, стапки и реформски сценарија (05.10.2026)",
      en: "Policy Study No. 61: the pension system to 2070, structural deficit, rates and reform scenarios (05.10.2026)",
    },
    publisher: "Finance Think",
    url: "https://financethink.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "dzr-piom-2024",
    title: {
      mk: "Ревизија на финансиските извештаи на Фондот на ПИОМ за 2024: негативно мислење (соопштение, 23.06.2026)",
      en: "Audit of the Pension and Disability Insurance Fund's 2024 accounts: adverse opinion (press release, 23.06.2026)",
    },
    publisher: "Државен завод за ревизија",
    url: "https://dzr.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "wb-pfr-2024",
    title: {
      mk: "Преглед на јавните финансии (Public Finance Review), 13.12.2024",
      en: "Public Finance Review, 13.12.2024",
    },
    publisher: "World Bank",
    url: "https://documents.worldbank.org/",
    checkedOn: "2026-11-27",
  },
  {
    id: "imf-art4-2025",
    title: {
      mk: "Консултации по член IV за 2025: соопштение и извештај (26.02.2025)",
      en: "2025 Article IV consultation: press release and staff report (26.02.2025)",
    },
    publisher: "International Monetary Fund",
    url: "https://www.imf.org/",
    checkedOn: "2026-11-27",
  },
  {
    id: "imf-cr-2026",
    title: {
      mk: "Country Report бр. 26/124, Selected Issues (член IV 2026), 12.05.2026",
      en: "Country Report No. 26/124, Selected Issues (2026 Article IV), 12.05.2026",
    },
    publisher: "International Monetary Fund",
    url: "https://www.imf.org/",
    checkedOn: "2026-11-27",
  },
  {
    id: "eu-report-2025",
    title: {
      mk: "Извештај за Македонија 2025 (пакет за проширување), 04.11.2025",
      en: "Macedonia 2025 Report (enlargement package), 04.11.2025",
    },
    publisher: "European Commission",
    url: "https://enlargement.ec.europa.eu/document/download/267b368e-6b55-4a42-bb72-6395593de4da_en?filename=north-macedonia-report-2025.pdf",
    checkedOn: "2026-11-27",
  },
  {
    id: "ener-2026-11-22",
    title: {
      mk: "Предлог-закон за изменување и дополнување на Законот за пензиското и инвалидското осигурување, објавен 22.11.2026",
      en: "Draft law amending the Law on Pension and Disability Insurance, published 22.11.2026",
    },
    publisher: "ЕНЕР — Единствен национален електронски регистар на прописи",
    url: "https://ener.gov.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "sobranie-drafts-2026-10",
    title: {
      mk: "Предлог-закони за задолжително капитално финансирано пензиско осигурување: повеќе фондови, лимити на провизии, 10.2026",
      en: "Draft laws on mandatory fully funded pension insurance: multi-funds, fee caps, 10.2026",
    },
    publisher: "Собрание",
    url: "https://www.sobranie.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "zpio-art-120",
    title: {
      mk: "Закон за пензиското и инвалидското осигурување, член 120: 6% од бруто-платата во вториот столб (преку страницата на Министерството)",
      en: "Law on Pension and Disability Insurance, Article 120: 6% of gross pay to the second pillar (via the Ministry's page)",
    },
    publisher: "Министерство за труд и социјална политика",
    url: "https://mtsp.gov.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "mtsp-system",
    title: {
      mk: "Пензискиот систем: старосна граница 64/62, најмалку 15 години стаж, членство во вториот столб",
      en: "The pension system: retirement age 64/62, at least 15 years of service, second-pillar membership",
    },
    publisher: "Министерство за труд и социјална политика",
    url: "https://mtsp.gov.mk/",
    checkedOn: "2026-11-27",
  },
  {
    id: "constitution-wipolex",
    title: {
      mk: "Устав на Република Македонија, членови 71 и 73 (текст на WIPO Lex)",
      en: "Constitution of the Republic of Macedonia, Articles 71 and 73 (text on WIPO Lex)",
    },
    publisher: "WIPO Lex",
    url: "https://www.wipo.int/wipolex/en/text/437774",
    checkedOn: "2026-11-27",
  },
  {
    id: "spec-glide-path",
    title: {
      mk: "Нацрт за идеален пензиски систем, 27.11.2026: дел 2 (земји), дел 4.1 (постоечкиот систем), дел 5.2 (акции по возраст), слој 1 (провизии), слој 2 (исплата)",
      en: "Ideal pension system blueprint, 27.11.2026: section 2 (countries), 4.1 (the existing system), 5.2 (equity glide path), Layer 1 (fees), Layer 2 (pay-out)",
    },
    publisher: "Пензија 2060",
    url: "https://penzija2060.expo.app/presmetaj#pretpostavki",
    checkedOn: "2026-11-28",
  },
];

export const sourceById = (id: string): Source | undefined => SOURCES.find((s) => s.id === id);
