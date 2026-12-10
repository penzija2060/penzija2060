const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// The latest of several yyyy-mm-dd dates (the string order is the date order).
export const latestUpdated = (...dates: string[]): string => {
  for (const date of dates) {
    if (!ISO_DATE.test(date)) throw new Error(`Not a yyyy-mm-dd date: ${date}`);
  }
  return dates.reduce((latest, date) => (date > latest ? date : latest));
};
