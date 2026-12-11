import type { LocalizedText } from "@/i18n/languages";

// The mistakes-and-changes log on /za-nas#dnevnik, newest first. Every factual correction gets a
// dated entry; changing a calculator assumption does too (spec section 8).
export type ChangelogEntry = { date: string; text: LocalizedText };

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "2026-12-11",
    text: {
      mk: "Секоја јавна страница има Markdown близнак (`.md`) и `llms.txt`; страниците носат структурирани податоци и датум на ажурирање; нова страница „Прашања и одговори“ и четири пресметани примери; на /pratenici стојат службените е-адреси на пратениците од отворените податоци на Собранието.",
      en: "Every public page has a Markdown twin (`.md`) and there is an `llms.txt`; pages carry structured data and a date of update; there is a new page, ‘Questions and answers’, and four worked examples; /pratenici lists the members' official email addresses from the Assembly's open data.",
    },
  },
  {
    date: "2026-12-06",
    text: {
      mk: "Датумот на нацрт-законот: записот на ЕНЕР е отворен на 02.11.2026, а текстот на нацртот е качен на 10.11.2026, не на 22.11.2026 (тоа е денот кога медиумите пишуваа за него). Рокот за коментари истекува на 10.12.2026. Новиот член во Законот за придонеси, според министерот, е 25-а, не 52-а.",
      en: "The draft law's date: the ENER entry opened on 02.11.2026 and the draft text was uploaded on 10.11.2026, not 22.11.2026 (the day the press reported it). Comments close on 10.12.2026. The new article in the Law on Contributions, per the minister, is 25-a, not 52-a.",
    },
  },
  {
    date: "2026-11-28",
    text: {
      mk: "Бројките на калкулаторот во првите скици (20.700 и ≈ 89.000) беа привремени: по Пензија 2060 моделот дава околу 17.900 ден. месечно (наместо 20.700), а само влезната провизија чини околу 41.700 ден. (наместо 89.000), за почетните вредности (30 години, 72.500 ден.).",
      en: "The calculator figures in the first mocks (20,700 and ≈ 89,000) were placeholders: under Пензија 2060 the model gives about 17,900 MKD a month (instead of 20,700), and the entry fee alone costs about 41,700 MKD (instead of 89,000), for the default inputs (age 30, 72,500 MKD).",
    },
  },
  {
    date: "2026-11-28",
    text: {
      mk: "Чекор 1 преформулиран: „но не и ветувањата“ наместо „кога е добро“. Намалувањето на придонесите од 2009–10 беше во криза, не во добри години.",
      en: "Step 1 reworded: ‘but not the promises’ instead of ‘when times are good’. The 2009–10 contribution cut happened during the crisis, not in good years.",
    },
  },
  {
    date: "2026-11-27",
    text: {
      mk: "Вториот столб е околу 20% од БДП (17,16% на крајот на 2024 според МАПАС, околу 20% денес), не 13,5% како во првата верзија на нацртот.",
      en: "The second pillar is about 20% of GDP (17.16% at the end of 2024 per MAPAS, about 20% today), not 13.5% as in the first version of the blueprint.",
    },
  },
  {
    date: "2026-11-27",
    text: {
      mk: "Стапката 19,9% важи само јули–декември 2026 и е прераспределба од осигурувањето за невработеност, не зголемување на вкупните придонеси.",
      en: "The 19.9% rate applies only from July to December 2026 and is a reallocation from unemployment insurance, not an increase in total contributions.",
    },
  },
  {
    date: "2026-11-27",
    text: {
      mk: "Просечната бруто-плата во 2006 била 23.037\u00A0ден. (Државен завод за статистика), не 24.000 како во првата верзија на нацртот.",
      en: "The average gross wage in 2006 was 23,037\u00A0MKD (State Statistical Office), not 24,000 as in the first version of the blueprint.",
    },
  },
];

export const UPDATED = "2026-12-11";
