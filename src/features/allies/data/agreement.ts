import type { LocalizedText } from "@/i18n/languages";

const t = (mk: string, en: string): LocalizedText => ({ mk, en });

// The five sentences an organisation or an expert signs. Agreement with these principles, not with
// the whole blueprint. Political parties are not shown on the wall (spec section 2).
export const AGREEMENT: LocalizedText[] = [
  t(
    "Придонесите на работникот се негова сопственост и се чуваат надвор од државниот буџет.",
    "A worker's contributions are the worker's property and are kept outside the state budget.",
  ),
  t(
    "Правилата за придонеси, усогласување и старосна граница се менуваат по формула, не по одлука пред избори.",
    "The rules on contributions, indexation and the retirement age change by formula, not by a decision before an election.",
  ),
  t(
    "Провизиите се ограничени близу цената на индексен фонд, без влезна провизија.",
    "Fees are capped near the cost of an index fund, with no entry fee.",
  ),
  t(
    "Парите на младите се инвестираат за долг рок, глобално, не во обврзници на сопствената држава.",
    "Young people's money is invested for the long term, globally, not in their own state's bonds.",
  ),
  t(
    "Секоја бројка што ја тврдиме има извор. Кога грешиме, го запишуваме.",
    "Every number we claim has a source. When we are wrong, we write it down.",
  ),
];

export const AGREEMENT_NOTE: LocalizedText = t(
  "Договорот не бара согласност со целиот нацрт „Пензија 2060“. Бара согласност со овие пет принципи.",
  "The agreement does not ask for agreement with the whole ‘Пензија 2060’ blueprint. It asks for agreement with these five principles.",
);

// The consent sentence the sign form shows next to its one checkbox, never pre-checked; its
// version is stored with the endorsement (spec amendment 13.10).
export const AGREEMENT_CONSENT_VERSION = "2026-11-28";

export const AGREEMENT_CONSENT: LocalizedText = t(
  "Се согласувам името, титулата или секторот, веб-страницата и цитатот што ги внесов да бидат објавени на оваа страница откако потписот ќе биде проверен. Е-поштата за контакт не се објавува.",
  "I agree that the name, title or sector, website and quote I entered may be published on this site once the signature is verified. The contact email is not published.",
);

export const UPDATED = "2026-12-10";
