import type { LocalizedText } from "@/i18n/languages";

// One entry per document the site cites. `url` comes from the research record only (the source
// list in docs/research/macedonia-facts.md, the spec, or a link printed in a saved source
// document); nothing is taken from memory. `kind` separates primary documents from press, which
// the site cites as "пренесено од" / "reported by". Internal documents (the spec and the blueprint)
// use their repository path. `checkedOn` is the date the research recorded.
export type Source = {
  id: string;
  kind: "primary" | "press";
  title: LocalizedText;
  publisher: string;
  url: string;
  checkedOn: string;
  // A citation of about 60 characters at most ("Finance Think, PS61, 05.10.2026"), for the place
  // where a source is named in a line: the step cards. Where there is none, a card names the
  // publisher; pages that have room cite the full title.
  short?: LocalizedText;
};

const CHECKED = "2026-11-27";

const primary = (
  id: string,
  publisher: string,
  mk: string,
  en: string,
  url: string,
  checkedOn = CHECKED,
): Source => ({ id, kind: "primary", title: { mk, en }, publisher, url, checkedOn });

const press = (id: string, publisher: string, mk: string, en: string, url: string): Source => ({
  id,
  kind: "press",
  title: { mk, en },
  publisher,
  url,
  checkedOn: CHECKED,
});

const MTSP_SYSTEM =
  "https://www.mtsp.gov.mk/mk-MK/penzisko-i-invalidsko-osiguruvanje/sistem-na-penziskoto-i-invalidskoto-osiguruvanje-na-rsm";

const REGISTRY: Source[] = [
  // Statutes, regulators, statistics.
  primary(
    "sobranie-opendata-mps",
    "Собрание",
    "Пратеници 2024-2028 (отворени податоци, JSON)",
    "Members of Parliament 2024-2028 (open data, JSON)",
    "https://opendata.sobranie.mk/mk/dataset/pratenici-2024-2028",
    "2026-12-11",
  ),
  primary(
    "zpio-art-120",
    "Министерство за социјална политика, демографија и млади (поранешно МТСП)",
    "Закон за пензиското и инвалидското осигурување, член 120: 6% од бруто-платата во вториот столб (преку страницата на Министерството за системот)",
    "Law on Pension and Disability Insurance, Article 120: 6% of gross pay to the second pillar (via the Ministry's page on the system)",
    MTSP_SYSTEM,
  ),
  primary(
    "mtsp-system",
    "Министерство за социјална политика, демографија и млади (поранешно МТСП)",
    "Системот на пензиското и инвалидското осигурување: старосна граница 64/62, најмалку 15 години стаж, членство во вториот столб (стапките на страницата се застарени)",
    "The pension and disability insurance system: retirement age 64/62, at least 15 years of service, second-pillar membership (the rates on the page are outdated)",
    MTSP_SYSTEM,
  ),
  primary(
    "ujp-rates-2019",
    "Управа за јавни приходи",
    "Соопштение за стапките на придонесите од 1 јануари 2020, со историјата на стапките (31.12.2019)",
    "Notice on contribution rates from 1 January 2020, with the history of the rates (31.12.2019)",
    "https://www.ujp.gov.mk/mk/javnost/soopstenija/pogledni/731",
  ),
  primary(
    "ujp-bases-2026",
    "Управа за јавни приходи",
    "Најниска и највисока основица за пресметка на придонеси за 2026 (22.01.2026)",
    "Lowest and highest contribution bases for 2026 (22.01.2026)",
    "https://ujp.gov.mk/;133305/javnost/soopstenija/pogledni/1187",
  ),
  primary(
    "gazette-148-2026",
    "Сметководство и даноци (блог)",
    "Службен весник 148/2026 од 06.07.2026: стапка од 19,9% за јули–декември 2026, резиме со текстот на одлуката (08.07.2026)",
    "Official Gazette 148/2026 of 06.07.2026: the 19.9% rate for July–December 2026, a summary with the text of the decision (08.07.2026)",
    "https://smetkovodstvoidanoci.wordpress.com/2026/07/08/%D0%B2%D0%BE-%D1%81%D0%BB%D1%83%D0%B6%D0%B1%D0%B5%D0%BD-%D0%B2%D0%B5%D1%81%D0%BD%D0%B8%D0%BA-%D0%B1%D1%80%D0%BE%D1%98-148-2026-%D0%BE%D0%B4-06-07-2026-%D0%B3%D0%BE%D0%B4%D0%B8%D0%BD%D0%B0-%D0%B5/",
  ),
  primary(
    "gazette-245-2018",
    "КБ Прво пензиско друштво",
    "Измени и дополнувања на Законот за пензиското и инвалидското осигурување, Службен весник 245/2018, објавени од друштвото на 08.01.2019",
    "Amendments to the Law on Pension and Disability Insurance, Official Gazette 245/2018, as published by the company on 08.01.2019",
    "https://kbprvo.com.mk/2019/01/08/%D1%81%D0%BE%D0%B3%D0%BB%D0%B0%D1%81%D0%BD%D0%BE-%D0%B8%D0%B7%D0%BC%D0%B5%D0%BD%D0%B8%D1%82%D0%B5-%D0%B8-%D0%B4%D0%BE%D0%BF%D0%BE%D0%BB%D0%BD%D1%83%D0%B2%D0%B0%D1%9A%D0%B0%D1%82%D0%B0-%D0%BD%D0%B0/",
  ),
  primary(
    "ustaven-sud-97-2019",
    "Уставен суд",
    "Одлука У.бр.97/2019 за измените од 2019, 09.12.2020",
    "Decision U.br.97/2019 on the 2019 amendments, 09.12.2020",
    "https://ustavensud.mk/2020/12/%d1%83-%d0%b1%d1%80-972019/",
  ),
  primary(
    "sso-wages-2026",
    "Државен завод за статистика",
    "МакСтат: просечна месечна бруто-плата по вработен, по месеци",
    "MakStat: average monthly gross wage per employee, by month",
    "https://makstat.stat.gov.mk/PXWeb/pxweb/mk/MakStat/MakStat__PazarNaTrud__Plati__MesecnaBrutoNeto/125_PazTrud_Mk_bruto_ml.px/",
  ),
  primary(
    "piom-stats-2026-09",
    "Фонд на пензиското и инвалидското осигурување",
    "Податоци за бројот на корисници на пензија и просечна пензија, септември 2026",
    "Data on the number of pension beneficiaries and the average pension, September 2026",
    "https://www.piom.com.mk/wp-content/uploads/2026/11/09-2026-%D0%9F%D0%BE%D0%B4%D0%B0%D1%82%D0%BE%D1%86%D0%B8-%D0%B7%D0%B0-%D0%B1%D1%80%D0%BE%D1%98%D0%BE%D1%82-%D0%BD%D0%B0-%D0%BA%D0%BE%D1%80%D0%B8%D1%81%D0%BD%D0%B8%D1%86%D0%B8%D1%82%D0%B5-%D0%BD%D0%B0-%D0%BF%D0%B5%D0%BD%D0%B7%D0%B8%D1%98%D0%B0-%D0%B8-%D0%BF%D1%80%D0%BE%D1%81%D0%B5%D1%87%D0%BD%D0%B0-%D0%BF%D0%B5%D0%BD%D0%B7%D0%B8%D1%98%D0%B0-Copy.pdf",
  ),
  primary(
    "mapas-2026-11-26",
    "МАПАС",
    "Почетна страница: членови и нето средства на задолжителните и доброволните пензиски фондови, 26.11.2026",
    "Home page: members and net assets of the mandatory and voluntary pension funds, 26.11.2026",
    "https://mapas.mk/pochetna/",
  ),
  primary(
    "mapas-q4-2025",
    "МАПАС",
    "Квартален статистички извештај бр. 80, состојба на 31.12.2025 (албанско издание; македонскиот фајл не беше достапен)",
    "Quarterly statistical report No. 80, as at 31.12.2025 (Albanian edition; the Macedonian file was unavailable)",
    "https://mapas.mk/wp-content/uploads/2026/02/kvartalen-statistichki-izvestaj-80_31122025_web_alb.pdf",
  ),
  primary(
    "mapas-ar-2024",
    "МАПАС",
    "Извештај за состојбите во капитално финансираното пензиско осигурување 2024 (табели за провизии 5.9–5.11, структура на вложувањата, приноси)",
    "Report on the state of fully funded pension insurance 2024 (fee tables 5.9–5.11, allocation, returns)",
    "https://mapas.mk/wp-content/uploads/2025/09/izveshtaj-kfpo_2024_web.pdf",
  ),
  primary(
    "mapas-faq-payout",
    "МАПАС",
    "Најчесто поставувани прашања (брошура): опциите за исплата од вториот столб",
    "Frequently asked questions (brochure): the pay-out options from the second pillar",
    "https://mapas.mk/wp-content/uploads/2023/02/brosura-najcesto-postavuvani-prasanja_mkd-final.pdf",
  ),
  primary(
    "dzr-piom-2024",
    "Државен завод за ревизија",
    "Ревизија на Фондот на ПИОМ за 2024: негативно мислење; 2.592.918.000 ден. нераспределени на 27.02.2026 (соопштение, 23.06.2026)",
    "Audit of the Pension and Disability Insurance Fund for 2024: adverse opinion; 2,592,918,000 MKD undistributed on 27.02.2026 (press release, 23.06.2026)",
    "https://dzr.mk/sites/default/files/2026-06/Soopstenie_PIOM_FINAL_ang_pdf.pdf",
  ),
  primary(
    "dzr-ageing-2026",
    "Државен завод за ревизија",
    "Ревизија на успешност „Стареење на населението“, 03.2026",
    "Performance audit ‘Ageing of the population’, 03.2026",
    "https://dzr.mk/sites/default/files/2026-06/KRI_RUS_Stareenje_naselenie_FINAL.pdf",
  ),
  primary(
    "aso-annuities-2026",
    "Агенција за супервизија на осигурување",
    "Труд на АСО за ануитетите и исплатата од вториот столб, 11.2026",
    "ASO paper on annuities and the second-pillar pay-out, 11.2026",
    "https://aso.mk/wp-content/uploads/2026/11/filip-filipovski-trud.pdf",
  ),
  // Studies and international reviews.
  primary(
    "financethink-ps61",
    "Finance Think",
    "Policy Study бр. 61 „Pension sustainability“: пензискиот систем до 2070, 05.10.2026",
    "Policy Study No. 61 ‘Pension sustainability’: the pension system to 2070, 05.10.2026",
    "https://www.financethink.mk/wp-content/uploads/2026/10/Policy-Study-Pension-sustainability.pdf",
  ),
  primary(
    "fiscal-council-2026",
    "Фискален совет / Универзитет на Југоисточна Европа",
    "Оценување на перформансите на вториот пензиски столб, 10.2026",
    "Evaluation of the performance of the second pension pillar, 10.2026",
    "https://www.fsovet.mk/wp-content/uploads/2026/10/%D0%9E%D1%86%D0%B5%D0%BD%D1%83%D0%B2%D0%B0%D1%9A%D0%B5-%D0%BD%D0%B0-%D0%9F%D0%B5%D1%80%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D0%BD%D1%81%D0%B8%D1%82%D0%B5-%D0%BD%D0%B0-%D0%92%D1%82%D0%BE%D1%80%D0%B8%D0%BE%D1%82-%D0%9F%D0%B5%D0%BD%D0%B7%D0%B8%D1%81%D0%BA%D0%B8-%D0%A1%D1%82%D0%BE%D0%BB%D0%B1-%D0%B2%D0%BE.pdf",
  ),
  primary(
    "wb-pfr-2024",
    "World Bank",
    "Public Finance Review (преглед на јавните финансии), 13.12.2024",
    "Public Finance Review, 13.12.2024",
    "https://www.worldbank.org/en/country/northmacedonia/publication/north-macedonia-public-finance-review",
  ),
  primary(
    "imf-art4-2025",
    "International Monetary Fund",
    "Заклучна изјава на мисијата по член IV 2025, 26.02.2025",
    "Staff concluding statement of the 2025 Article IV mission, 26.02.2025",
    "https://www.imf.org/en/news/articles/2025/02/26/cs-northmacedonia-2025",
  ),
  primary(
    "imf-art4-2026",
    "International Monetary Fund",
    "Заклучна изјава на мисијата по член IV 2026, 01.04.2026",
    "Staff concluding statement of the 2026 Article IV mission, 01.04.2026",
    "https://www.imf.org/en/news/articles/2026/03/31/mcs-04012026-north-macedonia-staff-concluding-statement-of-the-2026-article-iv-mission",
  ),
  primary(
    "imf-cr-2026",
    "International Monetary Fund",
    "Country Report бр. 26/124, Selected Issues, 12.05.2026",
    "Country Report No. 26/124, Selected Issues, 12.05.2026",
    "https://www.imf.org/-/media/files/publications/cr/2026/english/1mkdea2026002.pdf",
  ),
  primary(
    "eu-report-2025",
    "European Commission",
    "Извештај за Македонија 2025 (пакет за проширување), 04.11.2025",
    "Macedonia 2025 Report (enlargement package), 04.11.2025",
    "https://enlargement.ec.europa.eu/document/download/267b368e-6b55-4a42-bb72-6395593de4da_en?filename=north-macedonia-report-2025.pdf",
  ),
  primary(
    "trusti-fees",
    "Kosovo Pension Savings Trust (Trusti)",
    "Трусти, Косово: провизии, средства и членови, објавени на страницата (споредба)",
    "Trusti, Kosovo: fees, assets and members as published on its site (a comparator)",
    "https://trusti.org/en/",
  ),
  // The legislative procedure.
  primary(
    "constitution-wipolex",
    "WIPO Lex",
    "Устав на Република Македонија, членови 71 и 73 (текст на WIPO Lex)",
    "Constitution of the Republic of Macedonia, Articles 71 and 73 (text on WIPO Lex)",
    "https://www.wipo.int/wipolex/en/text/437774",
  ),
  primary(
    "law-referendum-2005",
    "Службен весник 81/2005 (копија објавена од Општина Гази Баба)",
    "Закон за референдум и други облици на непосредно изјаснување на граѓаните, Службен весник 81/2005, членови 66–73",
    "Law on Referendum and Other Forms of Direct Expression of Citizens, Official Gazette 81/2005, Articles 66–73",
    "https://business.gazibaba.gov.mk/media/pdf/zakonska_regulativa/pravni_raboti/neposredno_izjasnuvanje_na_gragjanite/1-referendum-i-drugi-oblici-na-neposredno-izjasnuvanje-na-graganjite.pdf",
  ),
  // The draft on ENER: the entry opened on 02.11.2026, the draft text (version 1.1) was uploaded
  // on 10.11.2026, and the press reported it on 22.11.2026; comments close on 10.12.2026.
  primary(
    "ener-2026-11-10",
    "ЕНЕР — Единствен национален електронски регистар на прописи",
    "Предлог-закон за изменување и дополнување на Законот за пензиското и инвалидското осигурување (запис од 02.11.2026, текст од 10.11.2026)",
    "Draft law amending the Law on Pension and Disability Insurance (entry of 02.11.2026, text of 10.11.2026)",
    "https://ener.gov.mk/Default.aspx?item=pub_regulation&subitem=view_reg_detail&itemid=124648",
  ),
  // Our own documents, by repository path (the repository is public).
  primary(
    "spec-glide-path",
    "Пензија 2060",
    "Дизајн на страницата, 28.11.2026, дел 8: претпоставките на калкулаторот (крива на акции по возраст, провизии, исплата, приноси)",
    "Site design document, 28.11.2026, section 8: the calculator's assumptions (equity glide path, fees, pay-out, returns)",
    "docs/superpowers/specs/2026-11-28-penzija-2060-design.md",
    "2026-11-28",
  ),
  primary(
    "blueprint-2026-11-27",
    "Пензија 2060",
    "Нацрт за идеален пензиски систем, 27.11.2026: дел 2 (осум земји и нивните механизми), дел 4.1 (постоечкиот систем), дел 5.2 (крива по возраст)",
    "Ideal pension system blueprint, 27.11.2026: section 2 (eight countries and their mechanisms), 4.1 (the existing system), 5.2 (the glide path)",
    "docs/research/2026-11-27-ideal-pension-system-spec.md",
    "2026-11-28",
  ),
  // Press and statements: cited as "пренесено од" / "reported by".
  press(
    "faktor-2026-11-23",
    "Фактор",
    "Завршна сметка на ПИОМ за 2025: над 40% од приходите од буџетот, 23.11.2026",
    "PIOM's final account for 2025: over 40% of revenue from the budget, 23.11.2026",
    "https://faktor.mk/penziskiot-fond-se-povekje-zavisi-od-drzavnata-kasa-namesto-da-se-osamostojuva-nad-40-otsto-od-prihodite-doagjaat-od-budzetot",
  ),
  press(
    "telma-2026-09-24",
    "Телма",
    "ПИОМ: пензиите се зголемуваат 3% по формулата, 24.09.2026",
    "PIOM: pensions rise 3% by the formula, 24.09.2026",
    "https://telma.com.mk/2026/09/24/piom-penzionerite-ke-dobijat-3-otsto-pokachuvane/",
  ),
  press(
    "novamakedonija-2026-11-15",
    "Нова Македонија",
    "Двегодишен отчет на ПИОМ: пензиите линеарно зголемени за 7.000 денари, 15.11.2026",
    "PIOM's two-year report: pensions raised linearly by 7,000 MKD, 15.11.2026",
    "https://novamakedonija.com.mk/ekonomija/memov-prezentirashe-dvegodishen-otchet-za-fondot-za-piom-penziite-linearno-zgolemeni-za-7-000-denari-vo-septemvri-i-za-tri-procenti/",
  ),
  press(
    "racin-2026-03",
    "Рацин",
    "Уставниот суд ја затвори постапката за линеарните зголемувања, 03.2026",
    "The Constitutional Court closed the review of the linear increases, 03.2026",
    "https://racin.mk/vesti/linearno-zgolemuvane-penzionerite-bez-zasluzhenite-penzii-rokovite-techat/",
  ),
  press(
    "vecer-2026-10-05",
    "Вечер",
    "Минимална и просечна пензија, десетгодишен преглед, 05.10.2026",
    "Minimum and average pension, a ten-year view, 05.10.2026",
    "https://vecer.mk/makedonija/9e96a44a-9b18-41ac-97f2-0182d23584b3-1",
  ),
  press(
    "vecer-2026-09-15",
    "Вечер",
    "Министерот за социјална политика, демографија и млади: повеќе фондови и докупување стаж, вториот столб не се укинува, 15.09.2026",
    "The minister for social policy, demography and youth: multi-funds and buying service, the second pillar is not abolished, 15.09.2026",
    "https://vecer.mk/makedonija/postabilni-penzii-i-poveke-optsii-za-osigurenitsite-vtoriot-stolb-ne-se-ukinuva-se-podgotvuvaat-multifondovi-i-dokupuvanje-stazh",
  ),
  press(
    "faktor-2026-10-20",
    "Фактор",
    "Нацрт-закони во Собранието: пониски провизии, акции во странство, 20.10.2026",
    "Draft laws in the Assembly: lower fees, equities abroad, 20.10.2026",
    "https://faktor.mk/vlasta-podgotvuva-pomali-provizii-za-privatnite-penziskite-drushtva-i-kje-gi-tera-da-kupuvaat-akcii-vo-stranstvo",
  ),
  press(
    "telma-2026-10-16",
    "Телма",
    "Пензиските пари на помладите ќе може да се вложуваат поризично, 16.10.2026",
    "Younger members' pension money may be invested with more risk, 16.10.2026",
    "https://telma.com.mk/2026/10/16/penziskite-pari-na-pomladite-vraboteni-ke-mozhe-da-se-investiraat-porizichno-zaradi-zgolemuvane-na-prinosite/",
  ),
  press(
    "a1on-2026-10-30",
    "А1он",
    "Премиерот и министерката за финансии за опциите за вториот столб, 30.10.2026",
    "The Prime Minister and the Finance Minister on the options for the second pillar, 30.10.2026",
    "https://a1on.mk/economy/makedonija-edinstvena-so-nepromenet-vtor-penziski-stolb-vladata-gi-razgleduva-site-opcii/",
  ),
  press(
    "360stepeni-2026-10-30",
    "360 степени",
    "Министерката за финансии: ги анализираме сите опции за вториот столб, 30.10.2026",
    "The Finance Minister: we are analysing every option for the second pillar, 30.10.2026",
    "https://360stepeni.mk/gi-analizirame-site-optsii-za-vtoriot-stolb-mladite-da-napravat-presmetki-dali-ke-im-gi-ispolni-penziskite-ochekuvana-veli-dimitrieska-kochoska/",
  ),
  press(
    "trn-2026-11-22",
    "ТРН",
    "Се менува законот за пензиите: кој ќе гарантира дека парите ќе одат во вториот столб, 22.11.2026",
    "The pension law is changing: who will guarantee that the money goes to the second pillar, 22.11.2026",
    "https://trn.mk/se-menuva-zakonot-za-penziite-koj-kje-garantira-deka-parite-kje-odat-vo-vtoriot-stolb/",
  ),
  press(
    "vistinomer-2026-11",
    "Вистиномер",
    "Проверка: не е точно дека 650.000 граѓани ќе останат без заштедите во вториот столб, 11.2026",
    "Fact-check: it is not true that 650,000 citizens will lose their second-pillar savings, 11.2026",
    "https://vistinomer.mk/ne-e-tochno-deka-650-000-gragjani-kje-ostanat-bez-zashtedite-vo-vtoriot-penziski-stolb/",
  ),
  press(
    "360stepeni-2026-11-27",
    "360 степени",
    "Пензиските друштва излегоа со податоци за приносите (МАПАС), 27.11.2026",
    "The pension companies published return figures (MAPAS data), 27.11.2026",
    "https://360stepeni.mk/penziskite-drushtva-izlegoa-so-podatotsi-za-prinosite-po-kritikite-od-premierot-za-upravuvaneto-so-parite-vo-vtoriot-stolb/",
  ),
  press(
    "bloombergadria-2026-11-26",
    "Bloomberg Adria",
    "Пензиска реформа: сигурни ли се идните македонски пензии, 26.11.2026",
    "Pension reform: are future Macedonian pensions secure, 26.11.2026",
    "https://mk.bloombergadria.com/ekonomija/makedonija/117915/penziska-reforma-sigurni-li-se-idnite-makedonski-penzii/news",
  ),
  press(
    "plusinfo-2026-09-21",
    "Плусинфо",
    "Дванаесет странски експерти бараат реформа на вториот столб по примерот на Полска, 21.09.2026",
    "Twelve foreign experts call for a second-pillar reform on the Polish model, 21.09.2026",
    "https://plusinfo.mk/dvanaeset-stranski-eksperti-baraat-reforma-na-vtoriot-penziski-stolb-po-primerot-na-polska-pomal-bu-etski-tovar-i-aven-dolg-bez-da-se-chepnat-zashtedite-na-osigurenicite/",
  ),
  press(
    "racin-2026-10-15",
    "Рацин",
    "ММФ ќе го проверува вториот пензиски столб во ноември, 15.10.2026",
    "The IMF will review the second pension pillar in November, 15.10.2026",
    "https://racin.mk/ekonomija/mmf-ke-go-proveruva-vtoriot-penziski-stolb-vo-noemvri/",
  ),
  press(
    "publikum-2026",
    "Публикум",
    "Бран на пензионери од вториот пензиски столб, 2026",
    "A wave of second-pillar pensioners, 2026",
    "https://www.publikum.mk/bran-na-penzioneri-od-vtoriot-penziski-stolb/",
  ),
];

// Short citations (see `Source.short`) for every source a step card cites, in the registry's own
// terms: outlet or body, the document in a few words, its date. The maintainer's content review
// fills in the rest.
const c = (mk: string, en: string): LocalizedText => ({ mk, en });

const SHORT: Record<string, LocalizedText> = {
  "ujp-rates-2019": c(
    "УЈП, стапки на придонеси, 31.12.2019",
    "Public Revenue Office, contribution rates, 31.12.2019",
  ),
  "financethink-ps61": c("Finance Think, PS61, 05.10.2026", "Finance Think, PS61, 05.10.2026"),
  "novamakedonija-2026-11-15": c("Нова Македонија, 15.11.2026", "Nova Makedonija, 15.11.2026"),
  "eu-report-2025": c(
    "ЕК, извештај за Македонија, 04.11.2025",
    "European Commission, Macedonia report, 04.11.2025",
  ),
  "imf-art4-2025": c("ММФ, член IV, 26.02.2025", "IMF, Article IV, 26.02.2025"),
  "mapas-ar-2024": c("МАПАС, годишен извештај 2024", "MAPAS, annual report 2024"),
  "mapas-q4-2025": c(
    "МАПАС, квартален извештај, 31.12.2025",
    "MAPAS, quarterly report, 31.12.2025",
  ),
  "mapas-2026-11-26": c("МАПАС, 26.11.2026", "MAPAS, 26.11.2026"),
  "dzr-piom-2024": c(
    "ДЗР, ревизија на ПИОМ, 23.06.2026",
    "State Audit Office, PIOM audit, 23.06.2026",
  ),
  "gazette-245-2018": c("Сл. весник 245/2018", "Official Gazette 245/2018"),
  "ener-2026-11-10": c("ЕНЕР, 10.11.2026", "ENER, 10.11.2026"),
  "mtsp-system": c(
    "Министерство за социјална политика, системот на ПИО",
    "Ministry of Social Policy, the pension system",
  ),
  "wb-pfr-2024": c(
    "Светска банка, преглед на јавни финансии, 13.12.2024",
    "World Bank, Public Finance Review, 13.12.2024",
  ),
  "blueprint-2026-11-27": c(
    "Пензија 2060, нацрт, 27.11.2026",
    "Пензија 2060, blueprint, 27.11.2026",
  ),
  "aso-annuities-2026": c("АСО, ануитети, 11.2026", "ASO, annuities, 11.2026"),
  "vecer-2026-09-15": c("Вечер, 15.09.2026", "Vecer, 15.09.2026"),
  "a1on-2026-10-30": c("А1он, 30.10.2026", "A1on, 30.10.2026"),
  "360stepeni-2026-10-30": c("360 степени, 30.10.2026", "360 степени, 30.10.2026"),
};

export const SOURCES: Source[] = REGISTRY.map((source) => {
  const short = SHORT[source.id];
  return short ? { ...source, short } : source;
});

export const sourceById = (id: string): Source | undefined => SOURCES.find((s) => s.id === id);

export const UPDATED = "2026-12-11";
