// The download of the MPs table: the route that serves it, the name the browser saves it under, and
// the address for a given party. Shared by the page's link and the route, so they cannot drift.
export const MPS_CSV_PATH = "/api/csv/pratenici";
export const MPS_CSV_FILENAME = "pratenici-penzija-2060.csv";

/** The address of the file for `party` (everybody when null). */
export const mpsCsvHref = (party: string | null): string =>
  party ? `${MPS_CSV_PATH}?partija=${encodeURIComponent(party)}` : MPS_CSV_PATH;
