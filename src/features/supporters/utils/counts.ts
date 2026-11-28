// "Ти би бил поддржувач #N": one more than the last number ever assigned, never `count + 1`. A
// deleted pledge keeps its number (retired, never reused), so the count of confirmed supporters
// can be lower than the last number.
export const nextNumber = (lastAssigned: number): number => lastAssigned + 1;
