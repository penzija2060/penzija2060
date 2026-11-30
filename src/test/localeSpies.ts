// Spies on every locale-aware method a string has (the collating one and the case-mapping ones,
// found by name), so a test can prove that a sort never asks the runtime's collation: Node and
// Chrome collate Macedonian differently. Restore them with `jest.restoreAllMocks()`.
export function spyOnLocaleMethods(): jest.SpyInstance[] {
  const methods = String.prototype as unknown as Record<string, (...args: never[]) => unknown>;
  return Object.getOwnPropertyNames(String.prototype)
    .filter((name) => /^(locale|toLocale)/.test(name))
    .map((name) => jest.spyOn(methods, name));
}
