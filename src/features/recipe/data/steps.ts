import type { LocalizedText } from "@/i18n/languages";

import type { Step } from "./types";

// The recipe: ten ways to ruin a pension system, nine of them taken. Dry, mechanisms only, never
// people or motives. Every value in a fact row is backed by a registry id (sources.ts); the prose
// repeats only numbers that a row of the same step already carries. The maintainer reviews every
// sentence before launch.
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
    summarySourceIds: ["ujp-rates-2026", "financethink-ps61"],
    done: true,
    since: "2009",
    facts: [
      {
        label: t(
          "Стапка на придонес за пензиско осигурување до 2008",
          "Pension contribution rate until 2008",
        ),
        value: t("21,2%", "21.2%"),
        sourceIds: ["ujp-rates-2026", "financethink-ps61"],
      },
      {
        label: t("Стапка во 2009, па од 2010 до 2018", "Rate in 2009, then from 2010 to 2018"),
        value: t("19%, потоа 18%", "19%, then 18%"),
        sourceIds: ["ujp-rates-2026", "financethink-ps61"],
      },
      {
        label: t("Стапка од 2020 до јуни 2026", "Rate from 2020 to June 2026"),
        value: t("18,8%", "18.8%"),
        sourceIds: ["ujp-rates-2026", "financethink-ps61"],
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
        sourceIds: ["ujp-rates-2026"],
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
    ],
    why: t(
      "Придонесот и ветувањето се две страни на истата сметка. Кога придонесот се намалува, а формулата за пензија останува иста, разликата не исчезнува: се сели во буџетот и ја плаќаат сите даночни обврзници, вклучително и оние што уште немаат право на пензија. Намалувањето од 2009 и 2010 се случи во криза; што и да биле причините, системот оттогаш троши повеќе отколку што собира, секоја година. Ниту една влада потоа не ја врати стапката, ниту ги намали ветувањата.",
      "The contribution and the promise are two sides of one account. When the contribution is cut and the pension formula stays the same, the difference does not disappear: it moves into the budget, paid by every taxpayer, including those with no pension right yet. The cut of 2009 and 2010 came during a crisis; whatever the reasons, the system has spent more than it collects every year since. No government afterwards restored the rate, nor reduced the promises.",
    ),
    instead: {
      rule: t(
        "Придонесите и правата се врзани со правило: пензијата следи од уплатеното и од приносот, а остатокот во првиот столб се балансира автоматски, не со одлука пред избори.",
        "Contributions and rights are tied by a rule: the pension follows from what was paid in and what it earned, and the residual first pillar balances itself automatically, not by a decision before an election.",
      ),
      countries: [
        {
          name: t("Шведска", "Sweden"),
          what: t(
            "Автоматско балансирање („сопирачка“): кога обврските ги надминуваат средствата, индексацијата се прилагодува механички.",
            "Automatic balancing (the ‘brake’): when liabilities exceed assets, indexation adjusts mechanically.",
          ),
        },
        {
          name: t("Австралија", "Australia"),
          what: t(
            "Придонесот е сопственост на работникот во одделен фонд; пониска стапка е видливо пониска сметка, не скриен дефицит.",
            "The contribution is the worker's property in a segregated fund; a lower rate is a visibly lower account, not a hidden deficit.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нема правило во ниту еден нацрт. Стапката 19,9% важи само до декември 2026 и е прераспределба, не зголемување; студијата на Finance Think за Фискалниот совет моделира 20% до 2030.",
        "No rule in any draft. The 19.9% rate applies only until December 2026 and is a reallocation, not an increase; the Finance Think study for the Fiscal Council models 20% by 2030.",
      ),
      sourceIds: ["ujp-rates-2026", "financethink-ps61"],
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
      "Линеарни зголемувања во 2024 и 2025, надвор од формулата. Критика од ЕУ и ММФ.",
      "Linear increases in 2024 and 2025, outside the formula. Criticised by the EU and the IMF.",
    ),
    summarySourceIds: ["eu-report-2025", "imf-art4-2025"],
    done: true,
    since: "2024",
    facts: [
      {
        label: t("Зголемувања надвор од индексацијата", "Increases outside indexation"),
        value: t(
          "Септември 2024 и март 2025: линеарно, а не по индексација; буџетот за 2025 предвидува нови",
          "September 2024 and March 2025: linear rather than by indexation; the 2025 budget plans further ones",
        ),
        sourceIds: ["eu-report-2025"],
      },
      {
        label: t("Оцена на Finance Think", "Finance Think's assessment"),
        value: t(
          "Повторливи ад хок и линеарни номинални зголемувања надвор од циклусот на индексација",
          "Recurring ad hoc and linear nominal increases outside the indexation cycle",
        ),
        sourceIds: ["financethink-ps61"],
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
        label: t(
          "Трансфери од буџетот кон пензискиот фонд, 2024",
          "Budget transfers to the pension fund, 2024",
        ),
        value: t(
          "Пораст за 1 процентен поен, на 11% од БДП",
          "Up 1 percentage point, to 11% of GDP",
        ),
        sourceIds: ["eu-report-2025"],
      },
      {
        label: t(
          "Што препорачува Finance Think наместо тоа",
          "What Finance Think recommends instead",
        ),
        value: t(
          "Гарантиран минимум врзан за праг на егзистенција, не административно утврден под со дискрециски зголемувања",
          "A minimum guarantee tied to a subsistence threshold, not an administratively set floor with discretionary increases",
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
          what: t(
            "Автоматското балансирање ги усогласува правата со средствата без парламентарна одлука.",
            "Automatic balancing aligns rights with assets without a parliamentary decision.",
          ),
        },
        {
          name: t("Данска", "Denmark"),
          what: t(
            "Клучните параметри се менуваат механички по закон; квалификувано мнозинство треба за да се блокира промената, не за да се донесе.",
            "Key parameters change mechanically by law; a supermajority is needed to block the change, not to pass it.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Ниту еден нацрт не содржи правило што ги исклучува зголемувањата надвор од формулата; Finance Think предлага индексација врзана со правило и автоматски праг за преиспитување.",
        "No draft contains a rule that rules out increases outside the formula; Finance Think proposes rule-bound indexation with an automatic review trigger.",
      ),
      sourceIds: ["financethink-ps61"],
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
        label: t(
          "Влезна провизија при стартот на вториот столб, 2006",
          "Entry fee at the start of the second pillar, 2006",
        ),
        value: t("8,50%", "8.50%"),
        sourceIds: ["mapas-ar-2024"],
      },
      {
        label: t(
          "Влезна провизија денес, од секоја уплата (2025)",
          "Entry fee today, on every contribution (2025)",
        ),
        value: t("1,70%", "1.70%"),
        sourceIds: ["mapas-q4-2025"],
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
          what: t(
            "Новите вработени автоматски одат во фондот што понудил најниска провизија на затворена аукција, на секои две години.",
            "New workers are automatically assigned to the fund that offered the lowest fee at a blind auction, every two years.",
          ),
        },
        {
          name: t("Шведска", "Sweden"),
          what: t(
            "Јавниот фонд AP7 Såfa е евтин пасивен избор по подразбирање и директно се натпреварува со приватните фондови.",
            "The public AP7 Såfa fund is a low-cost passive default that competes directly with the private funds.",
          ),
        },
      ],
      draftStatus: "partial",
      draftNote: t(
        "Нацртот во Собранието (10.2026) предвидува пониски лимити на провизиите, без бројка. Влезната провизија останува.",
        "The draft in the Assembly (10.2026) provides for lower fee caps, with no figure. The entry fee stays.",
      ),
      sourceIds: ["sobranie-drafts-2026-10"],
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
      "65% од вториот столб. Државата позајмува од нас и плаќа провизија за тоа.",
      "65% of the second pillar. The state borrows from us and pays a fee for it.",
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
          "Структурен дефицит на пензискиот систем што го покрива буџетот, 2025",
          "Structural pension deficit covered by the budget, 2025",
        ),
        value: t("54,4 милијарди ден., 5,2% од БДП", "54.4 billion MKD, 5.2% of GDP"),
        sourceIds: ["financethink-ps61"],
      },
    ],
    why: t(
      "Две третини од заштедите за старост им се позајмени на државата, која со тие пари, меѓу другото, ги покрива денешните пензии. Ризикот не е распределен: иста економија, иста демографија, ист буџет во двата столба. Ако 2060 е тешка година за буџетот, ќе биде тешка и за обврзниците во кои е вториот столб. А за позајмувањето од сопствените граѓани државата плаќа и провизија на друштвата. Диверзификацијата е единствениот бесплатен ручек во финансиите, и токму него го нема.",
      "Two thirds of the savings for old age are lent to the state, which uses the money, among other things, to cover today's pensions. The risk is not spread: same economy, same demography, same budget in both pillars. If 2060 is a hard year for the budget, it will be a hard year for the bonds the second pillar holds. And for borrowing from its own citizens the state also pays the companies a fee. Diversification is the one free lunch in finance, and it is the one thing missing.",
    ),
    instead: {
      rule: t(
        "Глобална диверзификација по правило: широки индекси на акции и обврзници од целиот свет, со лимит за домашни државни обврзници.",
        "Global diversification by rule: broad equity and bond indices from the whole world, with a cap on domestic government bonds.",
      ),
      countries: [
        {
          name: t("Шведска", "Sweden"),
          what: t(
            "AP7 Såfa, фондот по подразбирање, е глобален индексен фонд со многу ниска цена.",
            "AP7 Såfa, the default fund, is a global index fund at a very low cost.",
          ),
        },
        {
          name: t("Обединето Кралство", "United Kingdom"),
          what: t(
            "NEST ги инвестира младите во глобални акции и постепено преминува кон обврзници пред пензија.",
            "NEST invests the young in global equities and shifts gradually to bonds before retirement.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртот во Собранието (10.2026) дозволува странски акции до 60%, 45% и 15% според типот на фондот; лимит за домашни обврзници нема.",
        "The draft in the Assembly (10.2026) allows foreign equities up to 60%, 45% and 15% by fund type; there is no cap on domestic bonds.",
      ),
      sourceIds: ["sobranie-drafts-2026-10"],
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
          "Странски инвестициски фондови и акции, крај на 2024",
          "Foreign investment funds and equities, end of 2024",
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
          what: t(
            "NEST: фондови по година на раѓање што автоматски преминуваат од глобални акции кон обврзници пред пензија.",
            "NEST: funds by birth year that shift automatically from global equities to bonds before retirement.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          what: t(
            "Фонд по подразбирање според возраста на членот; никој не мора да избира за да биде правилно распределен.",
            "A default fund by the member's age; nobody has to choose to be allocated properly.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртот во Собранието (10.2026) воведува повеќе фондови (растечки, балансиран, конзервативен) според возраст, со преоден период од две години.",
        "The draft in the Assembly (10.2026) introduces multi-funds (growth, balanced, conservative) by age, with a two-year transition.",
      ),
      sourceIds: ["sobranie-drafts-2026-10"],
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
      "Парите што чекаат во ПИОМ не се инвестирани; за нив не тече принос. Два месеца чекање на секоја уплата, четириесет години по ред, е како секоја уплата да е направена со два месеца задоцнување. Поединечно е мало; збирно, за сите членови, е дел од целиот столб што никогаш не бил вложен. Доцнењето не е нечија злонамерност; тоа е последица на тоа што парите патуваат низ институција чиј основен проблем е што самата нема доволно пари.",
      "Money waiting at PIOM is not invested; it earns no return. Two months of waiting on every contribution, forty years in a row, is as if every contribution had been paid two months late. Each is small; together, for every member, it is a share of the whole pillar that was never invested. The delay is nobody's ill will; it is what happens when the money travels through an institution whose own problem is that it does not have enough money.",
    ),
    instead: {
      rule: t(
        "Уплата на денот на платата, директно на личната сметка, без посредник што самиот има дефицит; задоцнувањето е долг кон работникот, со камата.",
        "Payment on payday, straight to the personal account, with no intermediary that runs a deficit of its own; a delay is a debt to the worker, with interest.",
      ),
      countries: [
        {
          name: t("Австралија", "Australia"),
          what: t(
            "Payday Super: придонесот задолжително се уплаќа на денот кога се исплаќа платата.",
            "Payday Super: the contribution must be paid on the day wages are paid.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          what: t(
            "Индивидуални сметки: уплатата е сопственост на работникот од моментот кога е платена, не на државата.",
            "Individual accounts: the contribution is the worker's property from the moment it is paid, not the state's.",
          ),
        },
      ],
      draftStatus: "draft",
      draftNote: t(
        "Нацртот на ЕНЕР (22.11.2026): УЈП ги префрла придонесите следниот работен ден; ПИОМ ги подмирува заостанатите во рок од три месеци или плаќа надомест. Стапува во сила на 1 јули 2027.",
        "The ENER draft (22.11.2026): the Public Revenue Office transfers contributions the next working day; PIOM settles arrears within three months or pays compensation. In force from 1 July 2027.",
      ),
      sourceIds: ["ener-2026-11-22"],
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
    summarySourceIds: ["spec-glide-path", "ener-2026-11-22"],
    done: true,
    since: "2019",
    facts: [
      {
        label: t("Измена од 1 јануари 2019", "Change from 1 January 2019"),
        value: t(
          "Осигурениците родени пред 1967 и првпат вработени по 2003 се вратени во првиот столб",
          "Members born before 1967 and first employed after 2003 were moved back to the first pillar",
        ),
        sourceIds: ["spec-glide-path"],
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
        label: t("Нацрт-закон на ЕНЕР, 22.11.2026", "ENER draft law, 22.11.2026"),
        value: t(
          "Го брише членот 120, членот што ги гарантира 6% во законот за пензии",
          "Deletes Article 120, the article that fixes the 6% in the pension law",
        ),
        sourceIds: ["ener-2026-11-22"],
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
      "Штедењето за пензија има смисла само ако правилата траат колку и штедењето. Во 2019 цели генерации беа префрлени назад во првиот столб, со нивните сметки; аргументот беше дека така е подобро за нив, и за буџетот. Во 2026 нацртот го брише членот што ги гарантира шесте проценти во законот за пензии. Секоја од овие одлуки има своја причина. Заедно, тие му кажуваат на секој член на фондот дека правилата важат додека не затребаат парите.",
      "Saving for a pension makes sense only if the rules last as long as the saving. In 2019 whole generations were moved back to the first pillar, accounts included; the argument was that it was better for them, and for the budget. In 2026 the draft deletes the article that fixes the six percent in the pension law. Each of these decisions has a reason. Together they tell every fund member that the rules hold until the money is needed.",
    ),
    instead: {
      rule: t(
        "Сметката е сопственост на работникот, запишана во закон што не се менува со буџетот; кој е член се одредува еднаш, при првото осигурување, и не се менува со одлука.",
        "The account is the worker's property, written into a law that does not change with the budget; who is a member is decided once, at first insurance, and is not changed by decision.",
      ),
      countries: [
        {
          name: t("Австралија", "Australia"),
          what: t(
            "Законска приватна сопственост на средствата во независни фондови, надвор од билансот на државата.",
            "Legal private ownership of the assets in independent funds, outside the state's balance sheet.",
          ),
        },
        {
          name: t("Чиле", "Chile"),
          what: t(
            "Индивидуални сметки: средствата му припаѓаат на работникот без оглед на годината на раѓање.",
            "Individual accounts: the assets belong to the worker regardless of birth year.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нацртот на ЕНЕР (22.11.2026) го брише членот 120. Нашето барање е спротивното: 6% запишани во закон, не во подзаконски акт.",
        "The ENER draft (22.11.2026) deletes Article 120. Our demand is the opposite: 6% written into the law, not into a by-law.",
      ),
      sourceIds: ["ener-2026-11-22"],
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
    summarySourceIds: ["mtsp-system", "wb-pfr-2024", "spec-glide-path"],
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
        label: t(
          "Осигуреници на еден пензионер (Finance Think)",
          "Contributors per pensioner (Finance Think)",
        ),
        value: t(
          "1,75 во 2025; 1,50 во 2030; 1,29 во 2035; под 1,0 околу 2046",
          "1.75 in 2025; 1.50 in 2030; 1.29 in 2035; below 1.0 around 2046",
        ),
        sourceIds: ["financethink-ps61"],
      },
      {
        label: t("Проекција на Светска банка", "World Bank projection"),
        value: t(
          "Околу 1,04 осигуреници на еден пензионер до 2060–2070",
          "About 1.04 contributors per pensioner by 2060–2070",
        ),
        sourceIds: ["wb-pfr-2024"],
      },
      {
        label: t("Препорака на ММФ, 2025 и 2026", "IMF recommendation, 2025 and 2026"),
        value: t(
          "Постепено зголемување и изедначување на старосната граница за жени",
          "Gradually raise and equalise the retirement age for women",
        ),
        sourceIds: ["imf-art4-2025", "imf-cr-2026"],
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
          what: t(
            "Границата се усогласува механички со животниот век на секои пет години; за да се блокира треба квалификувано мнозинство.",
            "The age is adjusted mechanically to life expectancy every five years; blocking it takes a supermajority.",
          ),
        },
        {
          name: t("Шведска", "Sweden"),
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
      sourceIds: ["wb-pfr-2024", "imf-cr-2026"],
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
      "Ниту еден ануитет на пазарот. Првите генерации со два столба се пензионираат за неколку години.",
      "Not one annuity on the market. The first two-pillar generations retire in a few years.",
    ),
    summarySourceIds: ["wb-pfr-2024"],
    done: true,
    facts: [
      {
        label: t(
          "Пензионери од вториот столб до крајот на 2022 (Светска банка)",
          "Second-pillar pensioners by the end of 2022 (World Bank)",
        ),
        value: t("Само 30", "Only 30"),
        sourceIds: ["wb-pfr-2024"],
      },
      {
        label: t("Доживотен ануитет понуден на пазарот", "Lifetime annuity offered on the market"),
        value: t(
          "Ниту еден; Светска банка препорачува дизајн на исплатата",
          "None; the World Bank recommends a pay-out design",
        ),
        sourceIds: ["wb-pfr-2024"],
      },
      {
        label: t(
          "Членови што еден ден ќе треба да ја примат заштедата како пензија",
          "Members who will one day need their savings paid out as a pension",
        ),
        value: t("647.541", "647,541"),
        sourceIds: ["mapas-2026-11-26"],
      },
    ],
    why: t(
      "Дваесет години се градеше фазата на штедење, и ниту еден ден фазата на исплата. Ануитет на пазарот нема, па сè што е заштедено се дели на месеци по формула, без осигурување за оние што ќе живеат подолго од просекот. Тоа е спротивното од пензија: ризикот од долг живот го носи секој сам. Проблемот не е видлив додека пензионерите од вториот столб се малку; ќе стане видлив кога ќе дојдат првите големи генерации, за неколку години, со штедење што веќе не може да се поправи.",
      "For twenty years the saving phase was built, and the pay-out phase not for a day. There is no annuity on the market, so whatever was saved is divided into months by formula, with no insurance for those who live longer than average. That is the opposite of a pension: each person carries the risk of a long life alone. The problem is invisible while second-pillar pensioners are few; it becomes visible when the first large generations arrive, in a few years, with savings that can no longer be fixed.",
    ),
    instead: {
      rule: t(
        "Заеднички фонд за долговечност: при пензионирање заштедата влегува во колективен пул што плаќа доживотна месечна пензија; ризикот од долг живот се дели во генерацијата, без високи маржи на приватни ануитети.",
        "A collective longevity pool: at retirement the savings enter a shared pool that pays a lifelong monthly pension; the risk of a long life is shared within the cohort, without the high margins of private annuities.",
      ),
      countries: [
        {
          name: t("Холандија", "Netherlands"),
          what: t(
            "Колективно здружување на ризикот од долговечност: оние што живеат пократко ги финансираат оние што живеат подолго, во ист пул.",
            "Collective longevity risk-pooling: those who live shorter lives fund those who live longer, in one pool.",
          ),
        },
        {
          name: t("Данска", "Denmark"),
          what: t(
            "Доживотна исплата е стандардот; заедно со холандскиот модел е основата на вториот слој од нацртот.",
            "Lifelong pay-out is the standard; together with the Dutch model it is the basis of the blueprint's second layer.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Ниту еден нацрт не уредува исплата; Светска банка побара дизајн на исплатата уште во декември 2024.",
        "No draft regulates the pay-out; the World Bank asked for a pay-out design back in December 2024.",
      ),
      sourceIds: ["wb-pfr-2024"],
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
      "Уште не. Но нацртот го брише членот што ги гарантира 6%. Ова е чекорот што го спречуваме.",
      "Not yet. But the draft deletes the article that guarantees the 6%. This is the step we are here to prevent.",
    ),
    summarySourceIds: ["ener-2026-11-22"],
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
        label: t("Нацрт-закон на ЕНЕР, 22.11.2026", "ENER draft law, 22.11.2026"),
        value: t(
          "Го брише членот 120, законската гаранција за 6%",
          "Deletes Article 120, the statutory guarantee of the 6%",
        ),
        sourceIds: ["ener-2026-11-22"],
      },
      {
        label: t(
          "Дефицит на пензискиот систем без реформа (Finance Think)",
          "Pension deficit without reform (Finance Think)",
        ),
        value: t(
          "Расте до околу 6,6% од БДП во средината на 2030-тите",
          "Rises to about 6.6% of GDP by the mid-2030s",
        ),
        sourceIds: ["financethink-ps61"],
      },
      {
        label: t(
          "Заштеда што реформите може да ја донесат до 2035 (Finance Think)",
          "Savings reforms could bring by 2035 (Finance Think)",
        ),
        value: t("Околу 5,5 милијарди евра", "About 5.5 billion euros"),
        sourceIds: ["financethink-ps61"],
      },
    ],
    why: t(
      "Девет чекори го направија системот скап и слаб; десеттиот го прави неповратен. Секаде каде што се посегнало по сметките, се направило со разумни зборови: привремена пауза, пренасочување кон првиот столб, заштита од лоши приноси. И секаде каде што се случило, парите не се вратиле. Притисокот ќе расте: дефицитот расте, првите големи генерации доаѓаат, а на сметките има повеќе отколку што еден буџет може да одолее. Затоа барањето е едноставно и прво по ред: шесте проценти запишани во закон, со забрана за посегање. Не затоа што некој е злонамерен, туку затоа што искушението е структурно.",
      "Nine steps made the system expensive and weak; the tenth makes it irreversible. Wherever accounts have been reached for, it was done with reasonable words: a temporary pause, a redirection to the first pillar, protection from poor returns. And wherever it happened, the money did not come back. The pressure will grow: the deficit is rising, the first large generations are coming, and there is more in the accounts than a budget can resist. That is why the demand is simple and comes first: the six percent written into law, with a ban on reaching for it. Not because anyone is ill-intentioned, but because the temptation is structural.",
    ),
    instead: {
      rule: t(
        "Законска забрана за посегање по сметките: без општи вонредни повлекувања, без пренасочување на придонесите, без присилно купување на домашен долг; исклучок само за тешка болест, со судска проверка.",
        "A statutory ban on reaching for the accounts: no blanket emergency withdrawals, no redirection of contributions, no forced purchase of domestic debt; exceptions only for severe illness, with court review.",
      ),
      countries: [
        {
          name: t("Нов Зеланд", "New Zealand"),
          what: t(
            "KiwiSaver: законска забрана за општи повлекувања; ран пристап само при терминална болест или тешка состојба потврдена на суд.",
            "KiwiSaver: a statutory ban on blanket withdrawals; early access only for terminal illness or severe hardship confirmed in court.",
          ),
        },
        {
          name: t("Сингапур", "Singapore"),
          what: t(
            "CPF: пензиското штедење е одделена сметка, строго разделена од сè друго за што може да се трошат средствата.",
            "CPF: the retirement savings sit in a partitioned account, strictly separated from anything else the funds may be spent on.",
          ),
        },
      ],
      draftStatus: "none",
      draftNote: t(
        "Нацртот на ЕНЕР (22.11.2026) оди во спротивна насока: ја брише гаранцијата од законот. Забрана за посегање нема во ниту еден нацрт.",
        "The ENER draft (22.11.2026) goes the other way: it deletes the guarantee from the law. No draft contains a ban on reaching for the accounts.",
      ),
      sourceIds: ["ener-2026-11-22"],
    },
  },
];

export const stepByNumber = (n: number): Step | undefined => STEPS.find((s) => s.n === n);
