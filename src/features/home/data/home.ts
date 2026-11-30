import type { LocalizedText } from "@/i18n/languages";

// The draft law on ENER, as a source id, and the day it was published: the date in the kicker.
export const ENER_SOURCE_ID = "ener-2026-11-22";
export const ENER_DRAFT_DATE = "2026-11-22";

// The element id of the join form, which the "become #N" tile links to.
export const JOIN_ID = "pridruzi-se";

// Organisations the home page asks for before the first one has signed: "10 места" rather than a
// bare "0" (a zero reads as failure).
export const ORGANISATION_SLOTS = 10;

// The agencies whose data the page rests on, in the order the data strip names them. A source
// belongs to an agency when its id starts with `prefix`.
export const DATA_AGENCIES: { prefix: string; name: LocalizedText }[] = [
  { prefix: "mapas-", name: { mk: "МАПАС", en: "MAPAS" } },
  { prefix: "piom-", name: { mk: "ПИОМ", en: "PIOM" } },
  { prefix: "dzr-", name: { mk: "ДЗР", en: "Audit Office" } },
];
