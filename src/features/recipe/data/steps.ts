import type { LocalizedText } from "@/i18n/languages";

import type { Step } from "./types";

// The recipe: ten ways to ruin a pension system, nine of them taken. Dry, mechanisms only, never
// people or motives. Every value in a fact row is backed by a registry id (sources.ts); press is
// named in the label as "пренесено од" / "as reported by"; the prose repeats only numbers that a
// row of the same step already carries. The maintainer reviews every sentence before launch.
const t = (mk: string, en: string): LocalizedText => ({ mk, en });

export const STEPS: Step[] = [
  {
    n: 1,
    slug: "pridonesi",
    title: t(
      "Намали ги придонесите, но не и ветувањата",
      "Cut the contributions, but not the promises",
    ),
    definition: t(
      "Стапката на придонес е делот од бруто-платата што оди во пензискиот систем. Кога таа паѓа, а пензиите што се ветуваат остануваат исти, разликата ја плаќа буџетот, односно сите.",
      "The contribution rate is the share of gross pay that goes into the pension system. When it falls while the promised pensions stay the same, the budget, which is to say everyone, pays the difference.",
    ),
    summary: t(
      "21,2% во 2008, 18% во 2010. Пензиите што се ветуваа останаа исти.",
      "21.2% in 2008, 18% in 2010. The pensions that were promised stayed the same.",
    ),
    summarySourceIds: ["ujp-rates-2019", "financethink-ps61"],
    done: true,
    since: "2009",
    facts: [
      {
        label: t("Стапка на придонес за пензиско осигурување", "Pension contribution rate"),
        value: t(
          "21,2% до 2008; 19% во 2009; 18% од 2010 до 2018; 18,4% во 2019; 18,8% од 2020 до јуни 2026",
          "21.2% until 2008; 19% in 2009; 18% from 2010 to 2018; 18.4% in 2019; 18.8% from 2020 to June 2026",
        ),
        sourceIds: ["ujp-rates-2019", "financethink-ps61", "gazette-148-2026"],
      },
      {
        label: t(
          "Стапка од јули до декември 2026, привремено",
          "Rate from July to December 2026, temporary",
        ),
        value: t(
          "19,9%: прераспределба од осигурувањето за невработеност (1,2% → 0,1%); вкупните придонеси остануваат 28%",
          "19.9%: reallocated from unemployment insurance (1.2% → 0.1%); total contributions stay at 28%",
        ),
        sourceIds: ["gazette-148-2026"],
      },
      {
        label: t(
          "Структурен дефицит на пензискиот систем",
          "Structural deficit of the pension system",
        ),
        value: t(
          "3,1% од БДП во 2007, 4,7% во 2017, 5,2% (54,4 милијарди ден.) во 2025",
          "3.1% of GDP in 2007, 4.7% in 2017, 5.2% (54.4 billion MKD) in 2025",
        ),
        sourceIds: ["financethink-ps61"],
      },
      {
        label: t(
          "Трансфер од буџетот кон ПИОМ во 2025 (завршна сметка, пренесено од Фактор)",
          "Budget transfer to PIOM in 2025 (final account, as reported by Faktor)",
        ),
        value: t(
          "53,86 милијарди ден., 40,36% од приходите на Фондот; придонесите покриваат 58%",
          "53.86 billion MKD, 40.36% of the Fund's revenue; contributions cover 58%",
        ),
        sourceIds: ["faktor-2026-11-23"],
      },
      {
        label: t(
          "Расходи за пензии како дел од економијата",
          "Pension spending as a share of the economy",
        ),
        value: t("9,7% од БДП во 2007, 12,7% во 2025", "9.7% of GDP in 2007, 12.7% in 2025"),
        sourceIds: ["financethink-ps61"],
      },
    ],
    why: t(
      "Придонесот и ветувањето се две страни на истата сметка. Кога придонесот се намалува, а формулата за пензија останува иста, разликата не исчезнува: се сели во буџетот и ја плаќаат сите даночни обврзници, вклучително и оние што уште немаат право на пензија. Намалувањето од 2009 и 2010 се случи во криза; што и да биле причините, системот оттогаш троши повеќе отколку што собира, секоја година. Стапката никогаш не се врати на 21,2%.",
      "The contribution and the promise are two sides of one account. When the contribution is cut and the pension formula stays the same, the difference does not disappear: it moves into the budget, paid by every taxpayer, including those with no pension right yet. The cut of 2009 and 2010 came during a crisis; whatever the reasons, the system has spent more than it collects every year since. The rate never returned to 21.2%.",
    ),
    instead: {
      rule: t(
        "Придонесите и правата се врзани со правило: пензијата следи од уплатеното и од приносот, а остатокот во првиот столб се балансира автоматски, не со одлука пред избори.",
        "Contributions and rights are tied by a rule: the pension follows from what was paid in and what it earned, and the residual first pillar balances itself automatically, not by a decision before an election.",
      ),
      countries: [
        {
          name: t("Шведска", "Sweden"),
          code: "se",
          what: t(
            "Автоматско балансирање („сопирачка“): кога обврските ги надминуваат средствата, индексацијата се прилагодува механички.",
            "Automatic balancing (the ‘brake’): when liabilities exceed assets, indexation adjusts mechanically.",
          ),
        },
        {
          name: t("Австралија", "Australia"),
          code: "au",
          what: t(
            "Придонесот е сопственост на работникот во одделен фонд; пониска стапка е видливо пониска сметка, не скриен дефицит.",
            "The contribution is the worker's property in a segregated fund; a lower rate is a visibly lower account, not a hidden deficit.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нема правило во ниту еден нацрт. Стапката 19,9% важи само до декември 2026 и е прераспределба, не зголемување; пакетот на Фискалниот совет (05.10.2026) предлага 20% до 2030 со индексација врзана со правило.",
        "No rule in any draft. The 19.9% rate applies only until December 2026 and is a reallocation, not an increase; the Fiscal Council package (05.10.2026) proposes 20% by 2030 with rule-bound indexation.",
      ),
      sourceIds: ["gazette-148-2026", "financethink-ps61", "fiscal-council-2026"],
    },
  },
  {
    n: 2,
    slug: "zgolemuvanja-so-odluka",
    title: t(
      "Зголемувај пензии со одлука, не со формула",
      "Raise pensions by decision, not by formula",
    ),
    definition: t(
      "Индексацијата е правилото по кое пензиите растат со цените и платите (член 37 од Законот за пензиското и инвалидското осигурување). Линеарно зголемување е ист износ за сите, донесен со одлука, надвор од тоа правило.",
      "Indexation is the rule by which pensions follow prices and wages (Article 37 of the Law on Pension and Disability Insurance). A linear increase is the same amount for everyone, adopted by decision, outside that rule.",
    ),
    summary: t(
      "Четири линеарни зголемувања 2024–26, надвор од член 37. Критика од ЕУ и ММФ.",
      "Four linear increases in 2024–26, outside Article 37. Criticised by the EU and the IMF.",
    ),
    summarySourceIds: ["novamakedonija-2026-11-15", "eu-report-2025", "imf-art4-2025"],
    done: true,
    since: "2024",
    facts: [
      {
        label: t(
          "Зголемувања надвор од индексацијата (Европска комисија)",
          "Increases outside indexation (European Commission)",
        ),
        value: t(
          "Септември 2024 и март 2025: линеарно, а не по индексација; буџетот за 2025 предвидува нови",
          "September 2024 and March 2025: linear rather than by indexation; the 2025 budget plans further ones",
        ),
        sourceIds: ["eu-report-2025"],
      },
      {
        label: t(
          "Четири линеарни зголемувања 2024–2026 (отчет на ПИОМ, пренесено од Нова Македонија)",
          "Four linear increases 2024–2026 (PIOM's report, as reported by Nova Makedonija)",
        ),
        value: t(
          "Септември 2024, март 2025, септември 2025, март 2026: вкупно 7.000 ден. за секој пензионер",
          "September 2024, March 2025, September 2025, March 2026: 7,000 MKD in total for every pensioner",
        ),
        sourceIds: ["novamakedonija-2026-11-15"],
      },
      {
        label: t("Препорака на ММФ, член IV 2025", "IMF recommendation, 2025 Article IV"),
        value: t(
          "Без ад хок зголемувања; индексација само според трошоците за живот",
          "No ad hoc increases; indexation by the cost of living only",
        ),
        sourceIds: ["imf-art4-2025"],
      },
      {
        label: t("Пензии во септември 2026 (ПИОМ)", "Pensions in September 2026 (PIOM)"),
        value: t(
          "Просечна пензија 28.935 ден.; 98.888 пензионери (28%) на минималната од 21.515 ден. (група III, пензионирани по 2002), која беше 7.783 ден. во 2016",
          "Average pension 28,935 MKD; 98,888 pensioners (28%) on the minimum of 21,515 MKD (Group III, retired after 2002), which was 7,783 MKD in 2016",
        ),
        sourceIds: ["piom-stats-2026-09", "vecer-2026-10-05"],
      },
      {
        label: t("Оцена и предлог на Finance Think", "Finance Think's assessment and proposal"),
        value: t(
          "Повторливи ад хок и линеарни зголемувања надвор од циклусот на индексација; наместо тоа, гарантиран минимум врзан за праг на егзистенција",
          "Recurring ad hoc and linear increases outside the indexation cycle; instead, a minimum guarantee tied to a subsistence threshold",
        ),
        sourceIds: ["financethink-ps61"],
      },
    ],
    why: t(
      "Формулата е договор: пензиите растат колку цените и платите, секоја година, без да зависат од тоа кој е на власт. Одлуката за ист износ за сите го прекинува договорот два пати. Прво, трошокот не е планиран, па оди на товар на буџетот и на идните пензионери. Второ, кога зголемувањето зависи од одлука, секој следен избор носи очекување за нова одлука. Оние што добиле не се виновни; механизмот е.",
      "The formula is a contract: pensions grow with prices and wages, every year, regardless of who governs. A decision to pay the same amount to everyone breaks the contract twice. First, the cost is unplanned, so it falls on the budget and on future pensioners. Second, once a rise depends on a decision, every election brings the expectation of another. Those who received it are not to blame; the mechanism is.",
    ),
    instead: {
      rule: t(
        "Индексацијата се менува само по формула со автоматски стабилизатор; минимумот против сиромаштија е одделно правило со свој извор на пари.",
        "Indexation changes only by formula with an automatic stabiliser; the floor against poverty is a separate rule with its own funding.",
      ),
      countries: [
        {
          name: t("Шведска", "Sweden"),
          code: "se",
          what: t(
            "Автоматското балансирање ги усогласува правата со средствата без парламентарна одлука.",
            "Automatic balancing aligns rights with assets without a parliamentary decision.",
          ),
        },
        {
          name: t("Данска", "Denmark"),
          code: "dk",
          what: t(
            "Клучните параметри се менуваат механички по закон; квалификувано мнозинство треба за да се блокира промената, не за да се донесе.",
            "Key parameters change mechanically by law; a supermajority is needed to block the change, not to pass it.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Во септември 2026 пензиите повторно се усогласени по формулата (+3%, пренесено од Телма); Уставниот суд ја затвори постапката за линеарните зголемувања без мнозинство (03.2026, пренесено од Рацин). Правило што ги исклучува идните одлуки надвор од формулата нема во ниту еден нацрт; Finance Think предлага индексација врзана со правило и автоматски праг за преиспитување.",
        "In September 2026 pensions were again adjusted by the formula (+3%, as reported by Telma); the Constitutional Court closed its review of the linear increases without a majority (03.2026, as reported by Racin). No draft contains a rule that rules out future decisions outside the formula; Finance Think proposes rule-bound indexation with an automatic review trigger.",
      ),
      sourceIds: ["telma-2026-09-24", "racin-2026-03", "financethink-ps61"],
    },
  },
  {
    n: 3,
    slug: "vlezna-provizija",
    title: t(
      "Земи дел од секоја уплата пред да почне да расте",
      "Take a cut of every contribution before it starts to grow",
    ),
    definition: t(
      "Влезна провизија: процент што пензиското друштво го задржува од секоја месечна уплата, пред парите да бидат инвестирани. Малку на месец, многу за 40 години.",
      "Entry fee: the percentage a pension company keeps from every monthly contribution before the money is invested. A little each month, a lot over 40 years.",
    ),
    summary: t(
      "8,5% влезна провизија во 2006. Денес 1,7%. Се наплаќа пред првиот денар принос.",
      "An 8.5% entry fee in 2006. 1.7% today. Charged before the first denar of return.",
    ),
    summarySourceIds: ["mapas-ar-2024", "mapas-q4-2025"],
    done: true,
    since: "2006",
    facts: [
      {
        label: t("Влезна провизија од секоја уплата", "Entry fee on every contribution"),
        value: t(
          "8,50% при стартот (2006); 1,70% денес (2025)",
          "8.50% at the start (2006); 1.70% today (2025)",
        ),
        sourceIds: ["mapas-ar-2024", "mapas-q4-2025"],
      },
      {
        label: t(
          "Законски максимум за влезната провизија, 2024",
          "Statutory cap on the entry fee, 2024",
        ),
        value: t("2,00%", "2.00%"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "Месечна провизија на средствата, законски максимум од 2019",
          "Monthly asset fee, the statutory cap since 2019",
        ),
        value: t("0,030% месечно, 0,36% годишно", "0.030% a month, 0.36% a year"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "Приход на трите друштва од провизии, 2024",
          "Fee income of the three companies, 2024",
        ),
        value: t(
          "816 милиони ден., две третини од провизијата на средствата",
          "816 million MKD, two thirds from the asset fee",
        ),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "За споредба: Косово, јавниот фонд Trusti",
          "For comparison: Kosovo's public fund Trusti",
        ),
        value: t(
          "Провизии 0,30% + 0,047%; околу 3,6 милијарди евра за 909.000 членови",
          "Fees 0.30% + 0.047%; about 3.6 billion euros for 909,000 members",
        ),
        sourceIds: ["trusti-fees"],
      },
    ],
    why: t(
      "Провизијата се наплаќа пред да почне сложената камата. Денар земен од уплатата во 2026 не е еден денар помалку во 2060, туку колку што тој денар би пораснал за 34 години. Тоа е цената на вториот столб што никој не ја гледа на изводот: таму стои што е уплатено, не што можело да биде. Провизијата паѓаше со години, од 8,5% до 1,7%, но и денес се наплаќа пред првиот денар принос.",
      "The fee is charged before compound interest begins. A denar taken from a contribution in 2026 is not one denar less in 2060 but whatever that denar would have grown to in 34 years. It is the cost of the second pillar nobody sees on a statement: the statement shows what was paid in, not what could have been. The fee fell over the years, from 8.5% to 1.7%, yet it is still charged before the first denar of return.",
    ),
    instead: {
      rule: t(
        "Нула влезна провизија. Годишната провизија ограничена блиску до цената на индексен фонд, 0,05–0,25%, со аукција за новите членови на секои две години и јавен пасивен фонд како репер.",
        "Zero entry fee. The annual fee capped near the cost of an index fund, 0.05–0.25%, with an auction for new members every two years and a public passive fund as the benchmark.",
      ),
      countries: [
        {
          name: t("Чиле", "Chile"),
          code: "cl",
          what: t(
            "Новите вработени автоматски одат во фондот што понудил најниска провизија на затворена аукција, на секои две години.",
            "New workers are automatically assigned to the fund that offered the lowest fee at a blind auction, every two years.",
          ),
        },
        {
          name: t("Шведска", "Sweden"),
          code: "se",
          what: t(
            "Јавниот фонд AP7 Såfa е евтин пасивен избор по подразбирање и директно се натпреварува со приватните фондови.",
            "The public AP7 Såfa fund is a low-cost passive default that competes directly with the private funds.",
          ),
        },
      ],
      draftStatus: "partial",
      draftNote: t(
        "Нацртите во Собранието (10.2026, пренесено од Фактор и Телма) предвидуваат пониски лимити на провизиите, без бројка; влезната провизија останува. Евалуацијата на Фискалниот совет и ЈИЕУ (10.2026) моделира постепено намалување до 0,70% од уплатите и 0,18% од средствата до 2075.",
        "The drafts in the Assembly (10.2026, as reported by Faktor and Telma) provide for lower fee caps, with no figure; the entry fee stays. The Fiscal Council and SEEU evaluation (10.2026) models a gradual glide to 0.70% of contributions and 0.18% of assets by 2075.",
      ),
      sourceIds: [
        "blueprint-2026-11-27",
        "faktor-2026-10-20",
        "telma-2026-10-16",
        "fiscal-council-2026",
      ],
    },
    cost: "entryFee",
  },
  {
    n: 4,
    slug: "domashni-obvrznici",
    title: t(
      "Вложи ги заштедите во обврзници на сопствената држава",
      "Invest the savings in your own state's bonds",
    ),
    definition: t(
      "Државна обврзница е заем што граѓаните му го даваат на буџетот. Кога пензиските заштеди се во домашни обврзници, идната пензија зависи од истиот буџет што денес не може да ги плати пензиите.",
      "A government bond is a loan from citizens to the budget. When pension savings sit in domestic bonds, the future pension depends on the same budget that cannot pay today's pensions.",
    ),
    summary: t(
      "65% од вториот столб во обврзници на државата. Државата позајмува од нашите заштеди; провизиите ги плаќаме ние.",
      "65% of the second pillar in the state's bonds. The state borrows from our savings; we pay the fees.",
    ),
    summarySourceIds: ["mapas-ar-2024"],
    done: true,
    since: "2006",
    facts: [
      {
        label: t(
          "Домашни државни хартии од вредност во задолжителните фондови, крај на 2024",
          "Domestic government securities in the mandatory funds, end of 2024",
        ),
        value: t("64,93%", "64.93%"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "Странски инвестициски фондови, странски акции, домашни акции, депозити (крај на 2024)",
          "Foreign investment funds, foreign equities, domestic equities, deposits (end of 2024)",
        ),
        value: t("25,70%, 3,29%, 2,02%, 1,68%", "25.70%, 3.29%, 2.02%, 1.68%"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t("Домашни обврзници по фонд, крај на 2025", "Domestic bonds per fund, end of 2025"),
        value: t("63–64%", "63–64%"),
        sourceIds: ["mapas-q4-2025"],
      },
      {
        label: t(
          "Реален принос на задолжителните фондови од 2006 (МАПАС; друштвата, пренесено од 360 степени и Bloomberg Adria)",
          "Real return of the mandatory funds since 2006 (MAPAS; the companies, as reported by 360 степени and Bloomberg Adria)",
        ),
        value: t(
          "Околу 2,3% годишно над инфлација: 5,52% номинално / 2,29% реално (Сава) и 5,71% / 2,48% (КБ Прво) до 31.12.2025; 5,48% / 2,27% за системот до 30.09.2026; последните седум години −0,28% реално",
          "About 2.3% a year above inflation: 5.52% nominal / 2.29% real (Sava) and 5.71% / 2.48% (KB Prvo) to 31.12.2025; 5.48% / 2.27% system-wide to 30.09.2026; the last seven years −0.28% real",
        ),
        sourceIds: ["mapas-q4-2025", "360stepeni-2026-11-27", "bloombergadria-2026-11-26"],
      },
      {
        label: t(
          "Предлог на дванаесет меѓународни експерти (писмо од 03.08.2026, пренесено од Плусинфо)",
          "Proposal of twelve international experts (letter of 03.08.2026, as reported by Plusinfo)",
        ),
        value: t(
          "Делот во домашни обврзници да се претвори во сметки со условни придонеси по примерот на Полска (2014); заштеда од околу 2% од БДП годишно транзициски трошок",
          "Convert the domestic-bond share into notional accounts on the Polish model (2014); a saving of about 2% of GDP a year in transition cost",
        ),
        sourceIds: ["plusinfo-2026-09-21"],
      },
    ],
    why: t(
      "Две третини од заштедите за старост им се позајмени на државата, која со тие пари, меѓу другото, ги покрива денешните пензии. Ризикот не е распределен: иста економија, иста демографија, ист буџет во двата столба. Ако 2060 е тешка година за буџетот, ќе биде тешка и за обврзниците во кои е вториот столб. А провизиите на заштедите што седат претежно во тие обврзници ги плаќаат членовите. Диверзификацијата е единствениот бесплатен ручек во финансиите, и токму него го нема.",
      "Two thirds of the savings for old age are lent to the state, which uses the money, among other things, to cover today's pensions. The risk is not spread: same economy, same demography, same budget in both pillars. If 2060 is a hard year for the budget, it will be a hard year for the bonds the second pillar holds. And the fees on savings held mostly in those bonds are paid by the members. Diversification is the one free lunch in finance, and it is the one thing missing.",
    ),
    instead: {
      rule: t(
        "Глобална диверзификација по правило: широки индекси на акции и обврзници од целиот свет, со лимит за домашни државни обврзници.",
        "Global diversification by rule: broad equity and bond indices from the whole world, with a cap on domestic government bonds.",
      ),
      countries: [
        {
          name: t("Шведска", "Sweden"),
          code: "se",
          what: t(
            "AP7 Såfa, фондот по подразбирање, е глобален индексен фонд со многу ниска цена.",
            "AP7 Såfa, the default fund, is a global index fund at a very low cost.",
          ),
        },
        {
          name: t("Обединето Кралство", "United Kingdom"),
          code: "gb",
          what: t(
            "NEST ги инвестира младите во глобални акции и постепено преминува кон обврзници пред пензија.",
            "NEST invests the young in global equities and shifts gradually to bonds before retirement.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртите во Собранието (10.2026, пренесено од Фактор и Телма) дозволуваат странски акции до 60%, 45% и 15% според типот на фондот; лимит за домашни обврзници нема.",
        "The drafts in the Assembly (10.2026, as reported by Faktor and Telma) allow foreign equities up to 60%, 45% and 15% by fund type; there is no cap on domestic bonds.",
      ),
      sourceIds: ["faktor-2026-10-20", "telma-2026-10-16"],
    },
    cost: "allocation",
  },
  {
    n: 5,
    slug: "edno-portfolio",
    title: t(
      "Инвестирај ги парите на 25-годишник како на 60-годишник",
      "Invest a 25-year-old's money like a 60-year-old's",
    ),
    definition: t(
      "Животен циклус: правило по кое уделот на акции е висок додека пензијата е далеку и паѓа како што се приближува. Едно портфолио за сите возрасти го нема тоа правило.",
      "Lifecycle: a rule by which the share of equities is high while retirement is far away and falls as it approaches. One portfolio for every age has no such rule.",
    ),
    summary: t("Едно портфолио за сите 647.541 членови.", "One portfolio for all 647,541 members."),
    summarySourceIds: ["mapas-2026-11-26"],
    done: true,
    since: "2006",
    facts: [
      {
        label: t(
          "Членови на задолжителните пензиски фондови, 26.11.2026",
          "Members of the mandatory pension funds, 26.11.2026",
        ),
        value: t("647.541", "647,541"),
        sourceIds: ["mapas-2026-11-26"],
      },
      {
        label: t("Инвестициски портфолија по возраст", "Investment portfolios by age"),
        value: t(
          "Едно по фонд, исто за 25-годишник и за 63-годишник",
          "One per fund, the same for a 25-year-old and a 63-year-old",
        ),
        sourceIds: ["mapas-q4-2025"],
      },
      {
        label: t(
          "Странски инвестициски фондови, странски и домашни акции, крај на 2024",
          "Foreign investment funds, foreign and domestic equities, end of 2024",
        ),
        value: t("Околу 31% од средствата", "About 31% of the assets"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t("Препорака на Светска банка, 13.12.2024", "World Bank recommendation, 13.12.2024"),
        value: t(
          "Инвестирање по животен циклус и дизајн на исплатата",
          "Lifecycle investment and a pay-out design",
        ),
        sourceIds: ["wb-pfr-2024"],
      },
    ],
    why: t(
      "Триесет и пет години пред пензија, падот на берзата е вест, не загуба: има време да се надомести, а уплатите продолжуваат по пониски цени. Две години пред пензија истиот пад е загуба што не се враќа. Едно портфолио за сите мора да биде претпазливо за шеесетгодишникот, па затоа е претпазливо и за дваесетпетгодишникот, кој тоа го плаќа со децении пропуштен принос. Правилото е познато и едноставно: повеќе акции за младите, помалку за постарите, автоматски, без избор што никој не го прави.",
      "Thirty-five years before retirement, a stock-market fall is news, not a loss: there is time to recover, and contributions keep buying at lower prices. Two years before retirement the same fall is a loss that does not come back. One portfolio for everyone has to be cautious for the sixty-year-old, so it is cautious for the twenty-five-year-old too, who pays for it with decades of forgone return. The rule is known and simple: more equities for the young, fewer for the old, automatically, with no choice that nobody makes.",
    ),
    instead: {
      rule: t(
        "Фондови по генерација како избор по подразбирање: 90% акции до 40 години, потоа −2,2 процентни поени годишно до 35% на 65.",
        "Cohort funds as the default: 90% equities to age 40, then −2.2 percentage points a year to 35% at 65.",
      ),
      countries: [
        {
          name: t("Обединето Кралство", "United Kingdom"),
          code: "gb",
          what: t(
            "NEST: фондови по година на раѓање што автоматски преминуваат од глобални акции кон обврзници пред пензија.",
            "NEST: funds by birth year that shift automatically from global equities to bonds before retirement.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          code: "cl",
          what: t(
            "Фонд по подразбирање според возраста на членот; никој не мора да избира за да биде правилно распределен.",
            "A default fund by the member's age; nobody has to choose to be allocated properly.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Министерот најави повеќе фондови по возраст (15.09.2026, пренесено од Вечер); нацртите во Собранието (10.2026, Фактор, Телма) воведуваат три фонда (растечки, балансиран, конзервативен) според возраст, со преоден период од две години.",
        "The minister announced multi-funds by age (15.09.2026, as reported by Vecer); the drafts in the Assembly (10.2026, Faktor, Telma) introduce three funds (growth, balanced, conservative) by age, with a two-year transition.",
      ),
      sourceIds: [
        "spec-glide-path",
        "blueprint-2026-11-27",
        "vecer-2026-09-15",
        "faktor-2026-10-20",
        "telma-2026-10-16",
      ],
    },
    cost: "allocation",
  },
  {
    n: 6,
    slug: "zadocneti-uplati",
    title: t("Префрлај ги парите со задоцнување", "Transfer the money late"),
    definition: t(
      "Придонесот за вториот столб се плаќа со платата, но прво стигнува во ПИОМ, кој треба да го распредели на личната сметка во фондот. Секој ден меѓу тие две точки е ден без принос.",
      "The second-pillar contribution is paid with the wage, but it first reaches PIOM, which has to distribute it to the personal account in the fund. Every day between those two points is a day without return.",
    ),
    summary: t(
      "Околу два месеца доцнење. 2,6 милијарди денари нераспределени на 27.02.2026.",
      "About two months late. 2.6 billion MKD undistributed on 27.02.2026.",
    ),
    summarySourceIds: ["dzr-piom-2024"],
    done: true,
    facts: [
      {
        label: t(
          "Мислење на Државниот завод за ревизија за финансиските извештаи на ПИОМ, 2024",
          "State Audit Office opinion on PIOM's 2024 accounts",
        ),
        value: t("Негативно", "Adverse"),
        sourceIds: ["dzr-piom-2024"],
      },
      {
        label: t(
          "Придонеси за вториот столб нераспределени на лични сметки, 27.02.2026",
          "Second-pillar contributions not yet distributed to personal accounts, 27.02.2026",
        ),
        value: t("2.592.918.000 ден.", "2,592,918,000 MKD"),
        sourceIds: ["dzr-piom-2024"],
      },
      {
        label: t("Просечно задоцнување на уплатите", "Average delay of the transfers"),
        value: t("Околу два месеца", "About two months"),
        sourceIds: ["dzr-piom-2024"],
      },
      {
        label: t("Препорака на ММФ, член IV 2025", "IMF recommendation, 2025 Article IV"),
        value: t("Навремени трансфери кон вториот столб", "Timely transfers to the second pillar"),
        sourceIds: ["imf-art4-2025"],
      },
    ],
    why: t(
      "Парите што чекаат во ПИОМ не се инвестирани; за нив не тече принос. Два месеца чекање на секоја уплата, четириесет години по ред, е како секоја уплата да е направена со два месеца задоцнување. Поединечно е мало; збирно, за сите членови, е дел од целиот столб што никогаш не бил вложен. Доцнењето не е нечија злонамерност; ревизијата бележи просек од околу два месеца во 2024, без да наведе причина.",
      "Money waiting at PIOM is not invested; it earns no return. Two months of waiting on every contribution, forty years in a row, is as if every contribution had been paid two months late. Each is small; together, for every member, it is a share of the whole pillar that was never invested. The delay is nobody's ill will; the audit records an average of about two months in 2024 and names no cause.",
    ),
    instead: {
      rule: t(
        "Уплата на денот на платата, директно во фондот, на личната сметка; задоцнувањето е долг кон работникот, со камата.",
        "Payment on payday, straight into the fund, to the personal account; a delay is a debt to the worker, with interest.",
      ),
      countries: [
        {
          name: t("Австралија", "Australia"),
          code: "au",
          what: t(
            "Payday Super: придонесот задолжително се уплаќа на денот кога се исплаќа платата.",
            "Payday Super: the contribution must be paid on the day wages are paid.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          code: "cl",
          what: t(
            "Индивидуални сметки: уплатата е сопственост на работникот од моментот кога е платена, не на државата.",
            "Individual accounts: the contribution is the worker's property from the moment it is paid, not the state's.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртот на ЕНЕР (10.11.2026, пренесено од ТРН): УЈП ги префрла придонесите следниот работен ден; ПИОМ ги подмирува заостанатите во рок од три месеци или плаќа надомест. Стапува во сила на 1 јули 2027.",
        "The ENER draft (10.11.2026, as reported by TRN): the Public Revenue Office transfers contributions the next working day; PIOM settles arrears within three months or pays compensation. In force from 1 July 2027.",
      ),
      sourceIds: ["ener-2026-11-10", "trn-2026-11-22"],
    },
    cost: "delay",
  },
  {
    n: 7,
    slug: "menuvaj-chlenstvo",
    title: t(
      "Менувај кој е во системот кога ти одговара",
      "Change who is in the system when it suits you",
    ),
    definition: t(
      "Членството во вториот столб е договор на четириесет години. Кога законодавецот менува кој е внатре, а кој надвор, според тоа што му треба на буџетот оваа година, договорот престанува да биде договор.",
      "Membership of the second pillar is a forty-year contract. When the legislator changes who is in and who is out according to what the budget needs this year, the contract stops being a contract.",
    ),
    summary: t(
      "2019: цели генерации вратени во ПИОМ. 2026: членот 120 се брише.",
      "2019: whole generations moved back to PIOM. 2026: Article 120 is being deleted.",
    ),
    summarySourceIds: ["gazette-245-2018", "ener-2026-11-10"],
    done: true,
    since: "2019",
    facts: [
      {
        label: t(
          "Измена од 1 јануари 2019 (Службен весник 245/2018)",
          "Change from 1 January 2019 (Official Gazette 245/2018)",
        ),
        value: t(
          "Осигурениците родени пред 1967 и првпат вработени по 2003 се вратени во првиот столб; доброволните членови можеа да излезат до 30.09.2019, а молчењето значеше излез. Уставниот суд ја потврди измената (У.бр.97/2019, 09.12.2020)",
          "Members born before 1967 and first employed after 2003 were moved back to the first pillar; voluntary members could leave until 30.09.2019, and silence meant leaving. The Constitutional Court upheld the change (U.br.97/2019, 09.12.2020)",
        ),
        sourceIds: ["gazette-245-2018", "ustaven-sud-97-2019"],
      },
      {
        label: t(
          "Член 120 од Законот за пензиското и инвалидското осигурување",
          "Article 120 of the Law on Pension and Disability Insurance",
        ),
        value: t(
          "6% од бруто-платата оди во вториот столб",
          "6% of gross pay goes to the second pillar",
        ),
        sourceIds: ["zpio-art-120"],
      },
      {
        label: t(
          "Нацрт-закон на ЕНЕР, 10.11.2026 (пренесено од ТРН)",
          "ENER draft law, 10.11.2026 (as reported by TRN)",
        ),
        value: t(
          "Го брише членот 120; министерот вели дека стапката се пренесува во нов член 25-а од Законот за придонеси",
          "Deletes Article 120; the minister says the rate moves to a new Article 25-a of the Law on Contributions",
        ),
        sourceIds: ["ener-2026-11-10", "trn-2026-11-22"],
      },
      {
        label: t(
          "Вториот столб како дел од економијата, крај на 2024",
          "The second pillar as a share of the economy, end of 2024",
        ),
        value: t("17,16% од БДП", "17.16% of GDP"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "Членови и средства на задолжителните фондови, 26.11.2026",
          "Members and assets of the mandatory funds, 26.11.2026",
        ),
        value: t(
          "647.541 членови, околу 217,1 милијарди ден.",
          "647,541 members, about 217.1 billion MKD",
        ),
        sourceIds: ["mapas-2026-11-26"],
      },
    ],
    why: t(
      "Штедењето за пензија има смисла само ако правилата траат колку и штедењето. Во 2019 цели генерации беа префрлени назад во првиот столб, со нивните сметки. Во 2026 нацртот го брише членот 120 и, според министерот, ја сели стапката во Законот за придонеси. Секоја од овие одлуки има своја причина. Заедно, тие го менуваат договорот на кој се потпира четириесетгодишно штедење.",
      "Saving for a pension makes sense only if the rules last as long as the saving. In 2019 whole generations were moved back to the first pillar, accounts included. In 2026 the draft deletes Article 120 and, per the minister, moves the rate to the Law on Contributions. Each of these decisions has a reason. Together they change the contract that forty years of saving rests on.",
    ),
    instead: {
      rule: t(
        "Сметката е сопственост на работникот, запишана во закон што не се менува со буџетот; кој е член се одредува еднаш, при првото осигурување, и не се менува со одлука.",
        "The account is the worker's property, written into a law that does not change with the budget; who is a member is decided once, at first insurance, and is not changed by decision.",
      ),
      countries: [
        {
          name: t("Австралија", "Australia"),
          code: "au",
          what: t(
            "Законска приватна сопственост на средствата во независни фондови, надвор од билансот на државата.",
            "Legal private ownership of the assets in independent funds, outside the state's balance sheet.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          code: "cl",
          what: t(
            "Индивидуални сметки: средствата му припаѓаат на работникот без оглед на годината на раѓање.",
            "Individual accounts: the assets belong to the worker regardless of birth year.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртот на ЕНЕР (10.11.2026) го брише членот 120; министерот вели дека стапката се пренесува во нов член 25-а од Законот за придонеси. Бараме процентот да остане фиксиран во закон, не во одлука на Влада. Што нацртот не прави: не ги одзема заштедите (проверка на Вистиномер).",
        "The ENER draft (10.11.2026) deletes Article 120; the minister says the rate moves to a new Article 25-a of the Law on Contributions. We ask that the percentage stay fixed in law, not in a government decision. What the draft does not do: it does not take the savings away (a Vistinomer fact-check).",
      ),
      sourceIds: ["ener-2026-11-10", "trn-2026-11-22", "vistinomer-2026-11"],
    },
  },
  {
    n: 8,
    slug: "starosna-granica",
    title: t(
      "Остави политичарите да ја одредуваат старосната граница",
      "Let politicians set the retirement age",
    ),
    definition: t(
      "Старосна граница е возраста на која се стекнува право на пензија. Кога се менува со политичка одлука, не се менува; кога е врзана за животниот век, се менува сама, малку и предвидливо.",
      "The retirement age is the age at which the right to a pension begins. When it changes by political decision, it does not change; when it is tied to life expectancy, it changes by itself, a little and predictably.",
    ),
    summary: t(
      "64/62 непроменето. Најниска граница во ЕУ и Западен Балкан. Данска ја индексира автоматски.",
      "64/62, unchanged. The lowest in the EU and the Western Balkans. Denmark indexes it automatically.",
    ),
    summarySourceIds: ["mtsp-system", "wb-pfr-2024", "blueprint-2026-11-27"],
    done: true,
    facts: [
      {
        label: t("Старосна граница", "Retirement age"),
        value: t(
          "64 години за мажи, 62 за жени, со најмалку 15 години стаж",
          "64 for men, 62 for women, with at least 15 years of service",
        ),
        sourceIds: ["mtsp-system"],
      },
      {
        label: t(
          "Споредба со ЕУ и Западен Балкан (Светска банка)",
          "Compared with the EU and the Western Balkans (World Bank)",
        ),
        value: t("Најниска законска старосна граница", "The lowest statutory retirement age"),
        sourceIds: ["wb-pfr-2024"],
      },
      {
        label: t("Осигуреници на еден пензионер", "Contributors per pensioner"),
        value: t(
          "Finance Think: 1,75 во 2025, 1,50 во 2030, 1,29 во 2035, под 1,0 околу 2046; Светска банка: околу 1,04 до 2060–2070",
          "Finance Think: 1.75 in 2025, 1.50 in 2030, 1.29 in 2035, below 1.0 around 2046; World Bank: about 1.04 by 2060–2070",
        ),
        sourceIds: ["financethink-ps61", "wb-pfr-2024"],
      },
      {
        label: t(
          "Стареење на населението (ревизија на ДЗР)",
          "Ageing of the population (State Audit Office)",
        ),
        value: t(
          "Лица над 65 години: 19,1% во 2025, 32,6% во 2050; работоспособното население помало за 470.000 до 2055",
          "People over 65: 19.1% in 2025, 32.6% in 2050; the working-age population 470,000 smaller by 2055",
        ),
        sourceIds: ["dzr-ageing-2026"],
      },
      {
        label: t("Препорака на ММФ, 2025 и 2026", "IMF recommendation, 2025 and 2026"),
        value: t(
          "Постепено зголемување и изедначување на старосната граница за жени; пензиското финансирање додава 5,3% од БДП на јавниот долг до 2041",
          "Gradually raise and equalise the retirement age for women; pension financing adds 5.3% of GDP to public debt by 2041",
        ),
        sourceIds: ["imf-art4-2025", "imf-art4-2026", "imf-cr-2026"],
      },
    ],
    why: t(
      "Никој не сака да ја крене старосната граница, и никој не мора: луѓето живеат подолго и без одлука. Ако границата стои, а животот се продолжува, секоја пензија се исплаќа повеќе години од истите придонеси. Тоа е аритметика, не политика. Проблемот не е што политичарите одлучуваат лошо, туку што одлуката е непопуларна во секој момент, па се одложува до момент кога мала промена веќе не е доволна. Правило врзано за животниот век ја тргнува одлуката од масата: границата се поместува за месеци, не за години, и сите знаат однапред.",
      "Nobody wants to raise the retirement age, and nobody has to: people live longer without any decision. If the age stands still while life gets longer, every pension is paid for more years from the same contributions. That is arithmetic, not politics. The problem is not that politicians decide badly but that the decision is unpopular at every moment, so it is postponed until a small change is no longer enough. A rule tied to life expectancy takes the decision off the table: the age moves by months, not years, and everyone knows in advance.",
    ),
    instead: {
      rule: t(
        "Старосната граница е индексирана за животниот век по закон, автоматски, со иста граница за мажи и жени; промените се објавуваат со години однапред.",
        "The retirement age is indexed to life expectancy by law, automatically, with the same age for men and women; changes are announced years ahead.",
      ),
      countries: [
        {
          name: t("Данска", "Denmark"),
          code: "dk",
          what: t(
            "Границата се усогласува механички со животниот век на секои пет години; за да се блокира треба квалификувано мнозинство.",
            "The age is adjusted mechanically to life expectancy every five years; blocking it takes a supermajority.",
          ),
        },
        {
          name: t("Шведска", "Sweden"),
          code: "se",
          what: t(
            "Автоматски стабилизатори го држат системот во рамнотежа без одлука пред избори.",
            "Automatic stabilisers keep the system in balance without a decision before an election.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нема одлука ниту нацрт. Светска банка и ММФ препорачуваат зголемување и изедначување на границата; ниту еден нацрт не го предвидува.",
        "No decision and no draft. The World Bank and the IMF recommend raising and equalising the age; no draft provides for it.",
      ),
      sourceIds: ["wb-pfr-2024", "imf-art4-2026", "imf-cr-2026"],
    },
  },
  {
    n: 9,
    slug: "faza-na-isplata",
    title: t("Не изгради фаза на исплата", "Build no pay-out phase"),
    definition: t(
      "Фаза на исплата: правилата по кои заштеденото се претвора во месечна пензија до крајот на животот. Без неа, сметката е сума, не пензија.",
      "The pay-out phase: the rules by which what was saved becomes a monthly pension for life. Without it, the account is a sum, not a pension.",
    ),
    summary: t(
      "Ниту еден ануитет на пазарот, ниту еден пред 2029. 147 пензионери од вториот столб, сите на програмирана исплата.",
      "Not one annuity on the market, none before 2029. 147 second-pillar pensioners, all on programmed withdrawal.",
    ),
    summarySourceIds: ["aso-annuities-2026", "vecer-2026-09-15"],
    done: true,
    facts: [
      {
        label: t("Опции за исплата по закон (МАПАС)", "Pay-out options under the law (MAPAS)"),
        value: t(
          "Програмирани повлекувања или доживотен ануитет; во пракса само програмирани, бидејќи ануитет никој не нуди",
          "Programmed withdrawals or a lifetime annuity; in practice only programmed, because nobody offers an annuity",
        ),
        sourceIds: ["mapas-faq-payout", "aso-annuities-2026"],
      },
      {
        label: t(
          "Пензионери од вториот столб до крајот на 2022 (Светска банка)",
          "Second-pillar pensioners by the end of 2022 (World Bank)",
        ),
        value: t(
          "Само 30; ниту еден ануитет понуден; препорака за дизајн на исплатата",
          "Only 30; no annuity offered; a pay-out design recommended",
        ),
        sourceIds: ["wb-pfr-2024"],
      },
      {
        label: t(
          "Ануитети на пазарот (Агенција за супервизија на осигурување, 11.2026)",
          "Annuities on the market (Insurance Supervision Agency, 11.2026)",
        ),
        value: t(
          "Ниту еден осигурител не нуди; ниту еден не се очекува пред 2029",
          "No insurer offers one; none is expected before 2029",
        ),
        sourceIds: ["aso-annuities-2026"],
      },
      {
        label: t(
          "Првите пензионери од вториот столб (министерот, 15.09.2026, пренесено од Вечер)",
          "The first second-pillar pensioners (the minister, 15.09.2026, as reported by Vecer)",
        ),
        value: t(
          "147 лица, просечна пензија 9.878 ден.; 113 од нив дополнети до минималната",
          "147 people, average pension 9,878 MKD; 113 of them topped up to the minimum",
        ),
        sourceIds: ["vecer-2026-09-15"],
      },
      {
        label: t(
          "Бран на пензионери со два столба (пренесено од Публикум)",
          "A wave of two-pillar pensioners (as reported by Publikum)",
        ),
        value: t("Од 2029/30 натаму", "From 2029/30 onward"),
        sourceIds: ["publikum-2026"],
      },
    ],
    why: t(
      "Дваесет години се градеше фазата на штедење. Законот од 2012 дозволува ануитет или програмирани повлекувања, но ниту еден осигурител не нуди ануитет, па сè што е заштедено се дели на месеци по формула, без осигурување за оние што ќе живеат подолго од просекот. Тоа е спротивното од пензија: ризикот од долг живот го носи секој сам. Проблемот не е видлив додека пензионерите од вториот столб се 147; ќе стане видлив од 2029/30, кога ќе дојдат првите големи генерации, со штедење што веќе не може да се поправи.",
      "For twenty years the saving phase was built. The 2012 law allows an annuity or programmed withdrawals, but no insurer offers an annuity, so whatever was saved is divided into months by formula, with no insurance for those who live longer than average. That is the opposite of a pension: each person carries the risk of a long life alone. The problem is invisible while second-pillar pensioners number 147; it becomes visible from 2029/30, when the first large generations arrive, with savings that can no longer be fixed.",
    ),
    instead: {
      rule: t(
        "Заеднички фонд за долговечност: при пензионирање заштедата се здружува со заштедите на целата генерација, а фондот плаќа доживотна месечна пензија; ризикот од долг живот се дели во генерацијата, без високи маржи на приватни ануитети.",
        "A collective longevity pool: at retirement the savings enter a shared pool that pays a lifelong monthly pension; the risk of a long life is shared within the cohort, without the high margins of private annuities.",
      ),
      countries: [
        {
          name: t("Холандија", "Netherlands"),
          code: "nl",
          what: t(
            "Колективно здружување на ризикот од долговечност: оние што живеат пократко ги финансираат оние што живеат подолго, од истите здружени средства.",
            "Collective longevity risk-pooling: those who live shorter lives fund those who live longer, in one pool.",
          ),
        },
        {
          name: t("Данска", "Denmark"),
          code: "dk",
          what: t(
            "Доживотна исплата е стандардот; заедно со холандскиот модел е основата на вториот слој од нацртот.",
            "Lifelong pay-out is the standard; together with the Dutch model it is the basis of the blueprint's second layer.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Ниту еден нацрт не уредува исплата; Светска банка побара дизајн на исплатата уште во декември 2024, а Агенцијата за супервизија на осигурување не очекува ануитет пред 2029.",
        "No draft regulates the pay-out; the World Bank asked for a pay-out design back in December 2024, and the Insurance Supervision Agency expects no annuity before 2029.",
      ),
      sourceIds: ["wb-pfr-2024", "aso-annuities-2026"],
    },
  },
  {
    n: 10,
    slug: "posegni-vo-kriza",
    title: t("Посегни по сметките во криза", "Reach for the accounts in a crisis"),
    definition: t(
      "Кога буџетот има дефицит, а на индивидуални сметки лежат милијарди, секоја влада во криза го гледа истото решение: да ги „позајми“, пренасочи или национализира. Ова е единствениот чекор што Македонија уште не го направила.",
      "When the budget runs a deficit and billions sit in individual accounts, every government in a crisis sees the same solution: to ‘borrow’, redirect or nationalise them. This is the one step Macedonia has not yet taken.",
    ),
    summary: t(
      "Уште не. Но е на маса: „пауза“, „пренасочување“, „национализација“. Ова е чекорот што го спречуваме.",
      "Not yet. But it is on the table: ‘pause’, ‘redirection’, ‘nationalisation’. This is the step we are here to prevent.",
    ),
    summarySourceIds: ["a1on-2026-10-30", "360stepeni-2026-10-30"],
    done: false,
    facts: [
      {
        label: t(
          "Средства на индивидуални сметки во задолжителните фондови, 26.11.2026",
          "Assets in individual accounts in the mandatory funds, 26.11.2026",
        ),
        value: t(
          "Околу 217,1 милијарди ден. на 647.541 членови",
          "About 217.1 billion MKD for 647,541 members",
        ),
        sourceIds: ["mapas-2026-11-26"],
      },
      {
        label: t(
          "Нацрт-закон на ЕНЕР, 10.11.2026 (пренесено од ТРН)",
          "ENER draft law, 10.11.2026 (as reported by TRN)",
        ),
        value: t(
          "Го брише членот 120; стапката, според министерот, се пренесува во Законот за придонеси (член 25-а)",
          "Deletes Article 120; the rate, per the minister, moves to the Law on Contributions (Article 25-a)",
        ),
        sourceIds: ["ener-2026-11-10", "trn-2026-11-22"],
      },
      {
        label: t(
          "Опциите на Владата за вториот столб, 29–30.10.2026 (пренесено од А1он и 360 степени)",
          "The Government's options for the second pillar, 29–30.10.2026 (as reported by A1on and 360 степени)",
        ),
        value: t(
          "Пауза, пренасочување, намалување, доброволност или национализација („најмалку посакувана“); Македонија е единствена со непроменет втор столб, според министерката за финансии",
          "Pause, redirection, reduction, making it voluntary or nationalisation (‘least preferred’); Macedonia is the only country with an unchanged second pillar, per the Finance Minister",
        ),
        sourceIds: ["a1on-2026-10-30", "360stepeni-2026-10-30"],
      },
      {
        label: t(
          "Мисија на ММФ за вториот столб, ноември 2026 (пренесено од Рацин)",
          "IMF mission on the second pillar, November 2026 (as reported by Racin)",
        ),
        value: t(
          "Анализа на вториот столб по барање на Владата",
          "An analysis of the second pillar at the Government's request",
        ),
        sourceIds: ["racin-2026-10-15"],
      },
      {
        label: t(
          "Дефицит без реформа и цената на одложувањето",
          "The deficit without reform and the cost of delay",
        ),
        value: t(
          "Finance Think и Фискалниот совет: до околу 6,6% од БДП во средината на 2030-тите; реформите штедат околу 5,5 милијарди евра до 2035. ММФ: пензиското финансирање додава 5,3% од БДП на долгот до 2041",
          "Finance Think and the Fiscal Council: to about 6.6% of GDP by the mid-2030s; reforms save about 5.5 billion euros by 2035. IMF: pension financing adds 5.3% of GDP to debt by 2041",
        ),
        sourceIds: ["financethink-ps61", "fiscal-council-2026", "imf-art4-2026"],
      },
    ],
    why: t(
      "Девет чекори го направија системот скап и слаб; десеттиот го прави неповратен. Опциите што Владата ги наведе на 30.10.2026 звучат разумно: пауза, пренасочување, намалување, доброволност, национализација како најмалку посакувана. Притисокот ќе расте: дефицитот расте, првите големи генерации доаѓаат, а на сметките има повеќе отколку што еден буџет може да одолее. Затоа барањето е едноставно и прво по ред: шесте проценти фиксирани во закон, со забрана за посегање. Не затоа што некој е злонамерен, туку затоа што искушението е структурно.",
      "Nine steps made the system expensive and weak; the tenth makes it irreversible. The options the Government named on 30.10.2026 sound reasonable: a pause, redirection, reduction, making it voluntary, nationalisation as the least preferred. The pressure will grow: the deficit is rising, the first large generations are coming, and there is more in the accounts than a budget can resist. That is why the demand is simple and comes first: the six percent fixed in law, with a ban on reaching for it. Not because anyone is ill-intentioned, but because the temptation is structural.",
    ),
    instead: {
      rule: t(
        "Законска забрана за посегање по сметките: без општи вонредни повлекувања, без пренасочување на придонесите, без присилно купување на домашен долг; исклучок само за тешка болест, со судска проверка.",
        "A statutory ban on reaching for the accounts: no blanket emergency withdrawals, no redirection of contributions, no forced purchase of domestic debt; exceptions only for severe illness, with court review.",
      ),
      countries: [
        {
          name: t("Нов Зеланд", "New Zealand"),
          code: "nz",
          what: t(
            "KiwiSaver: законска забрана за општи повлекувања; ран пристап само при терминална болест или тешка состојба потврдена на суд.",
            "KiwiSaver: a statutory ban on blanket withdrawals; early access only for terminal illness or severe hardship confirmed in court.",
          ),
        },
        {
          name: t("Сингапур", "Singapore"),
          code: "sg",
          what: t(
            "CPF: пензиското штедење е одделена сметка, строго разделена од сè друго за што може да се трошат средствата.",
            "CPF: the retirement savings sit in a partitioned account, strictly separated from anything else the funds may be spent on.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нацртот на ЕНЕР (10.11.2026) го брише членот 120 и, според министерот, ја сели стапката во Законот за придонеси, а Владата ги разгледува сите опции (30.10.2026). Забрана за посегање нема во ниту еден нацрт.",
        "The ENER draft (10.11.2026) deletes Article 120 and, per the minister, moves the rate to the Law on Contributions, while the Government reviews every option (30.10.2026). No draft contains a ban on reaching for the accounts.",
      ),
      sourceIds: ["ener-2026-11-10", "trn-2026-11-22", "a1on-2026-10-30"],
    },
  },
];

export const stepByNumber = (n: number): Step | undefined => STEPS.find((s) => s.n === n);

export const UPDATED = "2026-12-10";
