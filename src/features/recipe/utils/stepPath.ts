import type { Language } from "@/i18n/languages";
import { routeLanguage } from "@/i18n/route";

import { STEPS } from "../data/steps";

const STEP_NUMBER = /^(?:[1-9]|10)$/;

// A step number as the address spells it: a plain decimal, no leading zero, 1 to 10. Anything else
// is `null`.
export function parseStepNumber(value: string | string[] | undefined): number | null {
  if (typeof value !== "string" || !STEP_NUMBER.test(value)) return null;
  const n = Number(value);
  return n <= STEPS.length ? n : null;
}

export type StepPath =
  | { ok: true; n: number; language: Language }
  | { ok: false; language: Language };

// Is this pathname one of the ten step pages, `/recept/1` to `/recept/10`, or the same under `/en`
// (a trailing slash allowed)? The middleware answers every other `/recept/<anything>` with a 404,
// because the router renders a dynamic route for any value with HTTP 200.
export function isStepPath(pathname: string): StepPath {
  const language = routeLanguage(pathname);
  const match = /^(?:\/en)?\/recept\/([^/]+)\/?$/.exec(pathname);
  const n = parseStepNumber(match?.[1]);
  return n === null ? { ok: false, language } : { ok: true, n, language };
}
