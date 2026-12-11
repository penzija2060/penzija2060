import { examplesUpdated, workedExamples } from "@/features/calculator/data/examples";
import { formatDate, formatNumberIn } from "@/i18n/format";
import type { Language, LocalizedText } from "@/i18n/languages";

// The questions people ask, answered from the site's own content (the steps, the demands, the
// roadmap, the letter, the about page). Every answer is two to five sentences, states each number
// with its date and cites at least one registry source. An answer may hold `{{…}}` placeholders,
// filled by `faqAnswer` from computed values: the page, the Markdown twin and the JSON-LD all go
// through it, so they quote the same figures. Amounts are written "денари" / "MKD", never "ден.",
// so a full stop marks the end of a sentence. The maintainer reviews every string before launch.
export type FaqEntry = {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  sourceIds: string[];
};

const t = (mk: string, en: string): LocalizedText => ({ mk, en });
const NBSP = " ";

export const FAQ: FaqEntry[] = [
  {
    id: "vtor-stolb",
    question: t(
      "Што е вториот пензиски столб и колку од платата оди таму?",
      "What is the second pension pillar, and how much of my pay goes into it?",
    ),
    answer: t(
      `Вториот столб е лична сметка во задолжителен пензиски фонд, во која се штеди дел од придонесот за пензија. Денес, според член 120 од Законот за пензиското и инвалидското осигурување, таму одат 6% од бруто-платата. На 26.11.2026 задолжителните фондови имаа 647.541 членови и околу 217,1 милијарди${NBSP}денари. Првиот столб, ПИОМ, ги плаќа денешните пензии од денешните придонеси и од буџетот.`,
      `The second pillar is a personal account in a mandatory pension fund, where part of the pension contribution is saved. Today, under Article 120 of the Law on Pension and Disability Insurance, 6% of gross pay goes there. On 26 November 2026 the mandatory funds had 647,541 members and about 217.1 billion${NBSP}MKD. The first pillar, PIOM, pays today's pensions from today's contributions and from the budget.`,
    ),
    sourceIds: ["zpio-art-120", "mtsp-system", "mapas-2026-11-26"],
  },
  {
    id: "clen-120",
    question: t(
      "Што значи бришењето на член 120 од Законот за ПИО?",
      "What does deleting Article 120 of the pension law mean?",
    ),
    answer: t(
      "Членот 120 е одредбата според која 6% од бруто-платата оди во вториот столб. Нацрт-законот на ЕНЕР (текст од 10.11.2026) го брише овој член; според министерот, стапката се пренесува во нов член 25-а од Законот за придонеси (пренесено од ТРН, 22.11.2026). Затоа првото барање на иницијативата е процентот да остане фиксиран во закон, не во одлука на Влада.",
      "Article 120 is the provision under which 6% of gross pay goes to the second pillar. The draft law on ENER (text of 10 November 2026) deletes it; according to the minister, the rate moves to a new Article 25-a of the Law on Contributions (as reported by TRN, 22 November 2026). That is why the initiative's first demand is that the percentage stay fixed in law, not in a government decision.",
    ),
    sourceIds: ["zpio-art-120", "ener-2026-11-10", "trn-2026-11-22"],
  },
  {
    id: "rokovi",
    question: t(
      "Кога стапува во сила новиот закон и до кога можеа да се даваат коментари?",
      "When does the new law take effect, and until when could comments be made?",
    ),
    answer: t(
      "Текстот на нацрт-законот е објавен на ЕНЕР на 10.11.2026, а рокот за коментари беше 10.12.2026, триесет дена подоцна. Законот стапува во сила дури откако Собранието ќе го донесе и ќе биде објавен во Службен весник. На 10.12.2026 таков датум не е познат; статусот го следиме на страницата „Патот“.",
      "The text of the draft law was published on ENER on 10 November 2026, and the deadline for comments was 10 December 2026, thirty days later. The law takes effect only once the Assembly passes it and it is published in the Official Gazette. On 10 December 2026 no such date is known; we track the status on the page ‘The path’.",
    ),
    sourceIds: ["ener-2026-11-10", "trn-2026-11-22"],
  },
  {
    id: "kolku-gubam",
    question: t(
      "Колку ќе изгубам ако 6% престанат да се уплатуваат на мојата сметка?",
      "How much would I lose if the 6% stopped being paid into my account?",
    ),
    answer: t(
      `Зависи од возраста, платата и од тоа колку долго уплатите нема да одат на сметката. Пример од калкулаторот, со претпоставките од {{date}}: на {{age}} години и просечна бруто-плата од {{salary}}${NBSP}денари, вториот столб со денешните правила носи околу {{today}}${NBSP}денари месечно на 64 години, во денешни денари. Тоа е износот што зависи од шесте проценти, и секоја година без уплата го намалува. Со правилата на Пензија 2060 истите уплати би носеле {{blueprint}}${NBSP}денари, {{difference}}${NBSP}денари повеќе секој месец. Калкулаторот ја пресметува и твојата бројка.`,
      `It depends on your age, your pay and how long the payments stay away from the account. An example from the calculator, with the assumptions of {{date}}: at {{age}}, on the average gross wage of {{salary}}${NBSP}MKD, the second pillar under today's rules pays about {{today}}${NBSP}MKD a month at 64, in today's denars. That is the amount that rests on the six percent, and every year without a payment reduces it. Under the rules of Пензија 2060 the same payments would bring {{blueprint}}${NBSP}MKD, {{difference}}${NBSP}MKD more every month. The calculator works out your own figure too.`,
    ),
    sourceIds: ["sso-wages-2026", "zpio-art-120", "spec-glide-path"],
  },
  {
    id: "pet-baranja",
    question: t("Кои се петте барања на иницијативата?", "What are the initiative's five demands?"),
    answer: t(
      "Петте барања се за законите што се отворени оваа зима, 2026/27. Тие се: 6% за вториот столб фиксирани во закон, не во одлука на Влада; уплата на придонесот на денот на платата, директно на личната сметка; тврд лимит на провизиите и влезна провизија нула; фондови по генерација, со повеќе акции за младите; јавен пензиски калкулатор со отворени претпоставки. Статусот на секое барање, со датум и извор, е на страницата „Патот“.",
      "The five demands are for the laws that are open this winter, 2026/27. They are: the 6% for the second pillar fixed in law, not in a government decision; the contribution paid on payday, straight to the personal account; a hard cap on fees and an entry fee of zero; funds by generation, with more equities for the young; a public pension calculator with open assumptions. The status of each demand, with a date and a source, is on the page ‘The path’.",
    ),
    sourceIds: [
      "zpio-art-120",
      "ener-2026-11-10",
      "dzr-piom-2024",
      "faktor-2026-10-20",
      "wb-pfr-2024",
    ],
  },
  {
    id: "koj-stoi",
    question: t(
      "Кој стои зад Пензија 2060 и кој ја финансира?",
      "Who is behind Пензија 2060, and who funds it?",
    ),
    answer: t(
      `Пензија 2060 ја започна Михајло Симевски, програмер што работи во Скопје, во ноември 2026. Не е партија, не е пензиско друштво и не прима пари од ниту едно од двете. Досега е финансирана со 0${NBSP}денари (состојба 10.12.2026): хостингот е бесплатен, а работата волонтерска. Ако некогаш има донација, ќе биде објавена со износ и датум пред да се потроши.`,
      `Пензија 2060 was started by Mihajlo Simevski, a programmer who works in Skopje, in November 2026. It is not a party, not a pension company, and takes no money from either. Its funding so far is 0${NBSP}denars (as of 10 December 2026): the hosting is free and the work is voluntary. If there is ever a donation, it will be published with its amount and date before it is spent.`,
    ),
    sourceIds: ["blueprint-2026-11-27"],
  },
  {
    id: "sto-da-napravam",
    question: t("Што можам да направам јас?", "What can I do?"),
    answer: t(
      `Три работи, по ред. Приклучи се со е-пошта и добиј свој број на поддржувач; бројот на потврдени поддржувачи е јавен. Пиши му на својот пратеник за петте барања: на страницата „Пратеници“ има готово писмо, а одговорите се објавуваат со датум и извор. Ако законите не ги прифатат барањата, во резерва е граѓанска иницијатива по член 71 од Уставот: 10.000 потписи, дадени лично, во рок од 3${NBSP}месеци.`,
      `Three things, in order. Join with your email and get your own supporter number; the number of confirmed supporters is public. Write to your MP about the five demands: the page ‘MPs’ has a ready letter, and the answers are published with a date and a source. If the laws do not take the demands in, a citizens' initiative under Article 71 of the Constitution is in reserve: 10,000 signatures, given in person, within 3${NBSP}months.`,
    ),
    sourceIds: ["constitution-wipolex", "law-referendum-2005"],
  },
  {
    id: "koj-fond",
    question: t("Во кој фонд сум и како да проверам?", "Which fund am I in, and how do I check?"),
    answer: t(
      "Проверката е на страницата на МАПАС, агенцијата што ги надгледува пензиските фондови (mapas.mk), со твојот ЕМБГ. Таму пишува кое пензиско друштво ја води твојата сметка во вториот столб. На 26.11.2026 во задолжителните фондови имаше 647.541 членови. Пензија 2060 не го бара и не го чува твојот ЕМБГ, ниту фондот во кој си.",
      "The check is on the site of MAPAS, the agency that supervises the pension funds (mapas.mk), with your personal identification number. It shows which pension company manages your second-pillar account. On 26 November 2026 the mandatory funds had 647,541 members. Пензија 2060 neither asks for nor keeps your identification number, or the fund you are in.",
    ),
    sourceIds: ["mapas-2026-11-26"],
  },
  {
    id: "vlezna-provizija",
    question: t(
      "Што е влезна провизија и колку е денес?",
      "What is the entry fee, and how high is it today?",
    ),
    answer: t(
      "Влезната провизија е процентот што пензиското друштво го задржува од секоја месечна уплата, пред парите да бидат инвестирани. При стартот во 2006 беше 8,5%, на 31.12.2025 е 1,7%, а законскиот максимум во 2024 беше 2%. Се наплаќа пред првиот денар принос, па денар земен денес е денар помалку заедно со сè што би заработил до пензија. Иницијативата бара влезна провизија нула и тврд лимит на годишната провизија.",
      "The entry fee is the percentage a pension company keeps from every monthly contribution before the money is invested. At the start, in 2006, it was 8.5%; on 31 December 2025 it is 1.7%, and the statutory cap in 2024 was 2%. It is charged before the first denar of return, so a denar taken today is a denar less together with everything it would have earned by retirement. The initiative asks for an entry fee of zero and a hard cap on the annual fee.",
    ),
    sourceIds: ["mapas-ar-2024", "mapas-q4-2025"],
  },
  {
    id: "za-ili-protiv",
    question: t(
      "Дали иницијативата е за или против вториот столб?",
      "Is the initiative for or against the second pillar?",
    ),
    answer: t(
      "За вториот столб, со правилата фиксирани во закон. Сметката е сопственост на работникот, а нацртот за 2060 предлага пониски провизии, глобална диверзификација наместо околу 65% во домашни државни обврзници (крај на 2024) и доживотна исплата преку заеднички фонд за долговечност. Паузата, пренасочувањето или намалувањето на уплатите, опциите што Владата ги наведе на 30.10.2026, се чекорот што иницијативата сака да го спречи.",
      "For the second pillar, with its rules fixed in law. The account is the worker's property, and the blueprint for 2060 proposes lower fees, global diversification instead of about 65% in domestic government bonds (end of 2024) and a lifelong pay-out through a collective longevity pool. A pause, redirection or reduction of the payments, the options the Government named on 30 October 2026, is the step the initiative wants to prevent.",
    ),
    sourceIds: [
      "blueprint-2026-11-27",
      "mapas-ar-2024",
      "a1on-2026-10-30",
      "360stepeni-2026-10-30",
    ],
  },
  {
    id: "zashtedi",
    question: t(
      "Дали ќе ги изгубам парите што веќе ги имам во вториот столб?",
      "Will I lose the money I already have in the second pillar?",
    ),
    answer: t(
      "Вистиномер (11.2026) оцени дека не е точно тврдењето оти 650.000 граѓани ќе останат без заштедите во вториот столб. Ризикот е во правилата за натаму: нацртот на ЕНЕР (10.11.2026) го брише членот 120, а Владата на 30.10.2026 ги наведе паузата, пренасочувањето, намалувањето, доброволноста и национализацијата како опции, последната како најмалку посакувана. Ниту еден нацрт не содржи забрана за посегање по сметките, и затоа иницијативата ја бара.",
      "Vistinomer (11.2026) found untrue the claim that 650,000 citizens will lose their second-pillar savings. The risk lies in the rules from here on: the ENER draft (10 November 2026) deletes Article 120, and on 30 October 2026 the Government named a pause, redirection, reduction, making it voluntary and nationalisation as options, the last as the least preferred. No draft contains a ban on reaching for the accounts, which is why the initiative asks for one.",
    ),
    sourceIds: [
      "vistinomer-2026-11",
      "ener-2026-11-10",
      "a1on-2026-10-30",
      "360stepeni-2026-10-30",
    ],
  },
  {
    id: "deficit",
    question: t(
      "Зошто пензискиот систем има дефицит?",
      "Why does the pension system run a deficit?",
    ),
    answer: t(
      `Пензискиот систем со години троши повеќе отколку што собира. Во 2025 буџетот префрлил 53,86 милијарди${NBSP}денари во ПИОМ, 40,36% од приходите на Фондот, а придонесите покриле 58% (завршна сметка, пренесено од Фактор, 23.11.2026). Една причина е стапката на придонес: 21,2% до 2008, 18% од 2010 до 2018, а ветените пензии останаа исти. Според Finance Think (05.10.2026), структурниот дефицит во 2025 е 5,2% од БДП.`,
      `The pension system has spent more than it collects for years. In 2025 the budget transferred 53.86 billion${NBSP}MKD to PIOM, 40.36% of the Fund's revenue, while contributions covered 58% (final account, as reported by Faktor, 23 November 2026). One cause is the contribution rate: 21.2% until 2008, 18% from 2010 to 2018, while the promised pensions stayed the same. According to Finance Think (5 October 2026), the structural deficit in 2025 is 5.2% of GDP.`,
    ),
    sourceIds: ["faktor-2026-11-23", "ujp-rates-2019", "financethink-ps61"],
  },
  {
    id: "isplata",
    question: t(
      "Како ќе се исплаќа пензијата од вториот столб?",
      "How will the second-pillar pension be paid out?",
    ),
    answer: t(
      `Законот дозволува програмирани повлекувања или доживотен ануитет, но ниту еден осигурител не нуди ануитет, а Агенцијата за супервизија на осигурување не очекува ануитет пред 2029 (11.2026). Затоа заштеденото се дели на месеци по формула, без осигурување за оние што ќе живеат подолго од просекот. Според министерот (15.09.2026, пренесено од Вечер), првите 147 пензионери од вториот столб имаат просечна пензија од 9.878${NBSP}денари, а 113 од нив се дополнети до минималната. Нацртот за 2060 предлага заеднички фонд за долговечност што плаќа доживотна месечна пензија.`,
      `The law allows programmed withdrawals or a lifetime annuity, but no insurer offers an annuity, and the Insurance Supervision Agency expects none before 2029 (11.2026). So whatever was saved is divided into months by formula, with no insurance for those who live longer than average. According to the minister (15 September 2026, as reported by Vecer), the first 147 second-pillar pensioners have an average pension of 9,878${NBSP}MKD, and 113 of them are topped up to the minimum. The blueprint for 2060 proposes a collective longevity pool that pays a monthly pension for life.`,
    ),
    sourceIds: [
      "mapas-faq-payout",
      "aso-annuities-2026",
      "vecer-2026-09-15",
      "blueprint-2026-11-27",
    ],
  },
  {
    id: "zoshto-2060",
    question: t("Зошто токму 2060?", "Why 2060?"),
    answer: t(
      "Тоа е годината кога оние што во 2026 имаат 30 години ќе наполнат 64, старосната граница за мажите; за жените таа е 62. Нивната пензија ќе зависи од правилата што се одлучуваат сега, додека законите се отворени, затоа: твојата пензија се одлучува оваа зима, не во 2060.",
      "It is the year those who are 30 in 2026 turn 64, the retirement age for men; for women it is 62. Their pension will depend on rules decided now, while the laws are open, hence: your pension is decided this winter, not in 2060.",
    ),
    sourceIds: ["mtsp-system"],
  },
];

// Fills the placeholders of an answer from a worked example. The only place an answer is composed:
// the page, its Markdown twin and the FAQ JSON-LD all call it, so they quote the same figures.
export function faqAnswer(entry: FaqEntry, language: Language): string {
  const text = entry.answer[language];
  if (!text.includes("{{")) return text;
  const row = workedExamples().find(({ preset }) => preset.key === "average");
  if (!row) return text;
  const f = (value: number) => formatNumberIn(value, language);
  const values: Record<string, string> = {
    age: String(row.age),
    salary: f(row.preset.salary),
    today: f(row.comparison.today),
    blueprint: f(row.comparison.blueprint),
    difference: f(row.comparison.difference),
    date: formatDate(examplesUpdated(), language),
  };
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

export const UPDATED = "2026-12-11";
