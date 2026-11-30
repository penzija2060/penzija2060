// The fund-membership check on the MAPAS site (it asks for the personal ID number there, never
// here). Linked from the home page and from the welcome page.
export const MAPAS_FUND_CHECK = "https://mapas.mk/proverka-i-raspredelba-na-osigurenik/";

// The contact offices of the members of the Assembly on pratenici.mk (a map and a list; data of the
// Assembly's open data portal, as of 8 January 2026), in each language it has. Linked from the MPs
// page, under "Ask your MP".
export const PRATENICI_OFFICES = {
  mk: "https://pratenici.mk/offices/",
  en: "https://pratenici.mk/en/offices/",
} as const;

// When that data is from: the date the office data of pratenici.mk states ("по состојба со 8
// јануари 2026"), shown next to the number of members who have an office.
export const PRATENICI_OFFICES_DATE = "2026-01-08";
