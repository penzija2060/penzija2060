import type { LocalizedText } from "@/i18n/languages";

// The template letter a visitor copies and sends to their MP. Square brackets mark what the sender
// fills in. It asks for a public position on the five "now" demands and says where the answers
// are published; no party is named, no number that is not sourced on the site.
export type Letter = { subject: LocalizedText; body: LocalizedText };

export const MP_LETTER: Letter = {
  subject: {
    mk: "Прашање од избирач: петте барања за пензискиот систем",
    en: "A question from a voter: the five demands on the pension system",
  },
  body: {
    mk: [
      "Почитувани,",
      "",
      "Јас сум Ваш избирач од [град]. Ви пишувам за нацрт-законите за пензискиот систем што се на маса оваа зима, особено за вториот столб, во кој се штедат 6% од секоја плата.",
      "",
      "Ве молам, како мој претставник, јавно да се изјасните дали ги поддржувате овие пет барања:",
      "1. 6% за вториот столб фиксирани во закон, не во одлука на Влада.",
      "2. Уплата на придонесот на денот на платата, директно на личната сметка.",
      "3. Тврд лимит на провизиите и влезна провизија нула.",
      "4. Фондови по генерација: повеќе акции за младите, помалку за постарите, автоматски.",
      "5. Јавен пензиски калкулатор со отворени претпоставки.",
      "",
      "Одговорите на сите пратеници, со датум и извор, се објавуваат на penzija2060.com/pratenici. Ако нема одговор, во табелата стои „без одговор“.",
      "",
      "Секоја бројка што ја тврдиме има извор и датум, на истата страница. Ако некоја е грешна, ќе ја поправиме јавно.",
      "",
      "Со почит,",
      "[Име и презиме]",
      "[град], [датум]",
    ].join("\n"),
    en: [
      "Dear Member of Parliament,",
      "",
      "I am a voter from [town]. I am writing about the draft laws on the pension system that are on the table this winter, in particular the second pillar, where 6% of every wage is saved.",
      "",
      "As my representative, would you state publicly whether you support these five demands:",
      "1. The 6% for the second pillar fixed in law, not in a government decision.",
      "2. The contribution paid on payday, straight to the personal account.",
      "3. A hard cap on fees and an entry fee of zero.",
      "4. Funds by generation: more equities for the young, fewer for the old, automatically.",
      "5. A public pension calculator with open assumptions.",
      "",
      "The answers of all MPs, with a date and a source, are published at penzija2060.com/pratenici. Where there is no answer, the table says ‘no reply’.",
      "",
      "Every number we claim has a source and a date, on the same site. If one is wrong, we will correct it publicly.",
      "",
      "Yours sincerely,",
      "[Full name]",
      "[town], [date]",
    ].join("\n"),
  },
};

export const UPDATED = "2026-12-10";
