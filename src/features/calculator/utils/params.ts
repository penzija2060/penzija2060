import type { Language } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";

import { clampInputs, DEFAULT_INPUTS, type Inputs } from "../model";

// The calculator's address: `/presmetaj?vozrast=45&plata=90000`. The names are Macedonian, like
// the rest of the URLs, and are the same in both languages.
const AGE_PARAM = "vozrast";
const SALARY_PARAM = "plata";
export const CALCULATOR_PATH = "/presmetaj";

export type QueryParams = Record<string, string | string[] | undefined>;

// A query value is absent when it is missing or blank.
const isPresent = (value: string | string[] | undefined) =>
  value !== undefined && !(typeof value === "string" && value.trim() === "");

// Query values are strings; the model wants numbers. An array (a repeated parameter) is not a
// valid value, and `clampInputs` turns anything it cannot use into the default.
const toNumber = (value: string | string[] | undefined) =>
  typeof value === "string" && isPresent(value) ? Number(value) : undefined;

// `null` when the address carries neither input (nothing was shared). Otherwise both inputs are
// returned: one that is missing or unreadable takes its default, a number is clamped to the form.
export function inputsFromParams(params: QueryParams): Inputs | null {
  const age = params[AGE_PARAM];
  const salary = params[SALARY_PARAM];
  if (!isPresent(age) && !isPresent(salary)) return null;
  return clampInputs({ age: toNumber(age), salary: toNumber(salary) });
}

// The same, from a parsed address. A repeated parameter becomes an array, which is invalid.
export function inputsFromSearchParams(search: URLSearchParams): Inputs | null {
  const params: QueryParams = {};
  for (const key of new Set(search.keys())) {
    const values = search.getAll(key);
    params[key] = values.length === 1 ? values[0] : values;
  }
  return inputsFromParams(params);
}

export function paramsFromInputs({ age, salary }: Inputs): string {
  return new URLSearchParams({
    [AGE_PARAM]: String(age),
    [SALARY_PARAM]: String(salary),
  }).toString();
}

// A link to this calculation in `language`: relative, the caller adds the origin.
export const shareHref = (inputs: Inputs, language: Language) =>
  localizedHref(`${CALCULATOR_PATH}?${paramsFromInputs(inputs)}`, language);

// A shared link wins over what this visitor stored, which wins over the defaults (spec 13.8).
export function resolveInputs({
  url,
  stored,
}: {
  url: Inputs | null;
  stored: Inputs | null;
}): Inputs {
  return url ?? stored ?? { ...DEFAULT_INPUTS };
}
