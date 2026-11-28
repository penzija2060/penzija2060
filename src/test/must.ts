// Tests read optional values (array lookups, query results) through this instead of a non-null
// assertion (`!`), which the lint config forbids. It fails the test with a readable message.
export function must<T>(value: T | null | undefined, what = "value"): T {
  if (value === null || value === undefined) throw new Error(`${what} is missing`);
  return value;
}
