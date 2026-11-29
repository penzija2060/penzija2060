import { languageCodes } from "@/i18n/languages";
import { isValidEmail, normaliseEmail } from "@/lib/emailAddress";

import { AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import type { EndorseError, EndorsementInput } from "../types";

// Reads what the sign form posts. Nothing unexpected is stored as received, and a refusal names the
// field's message, never the value.

const NAME = { min: 2, max: 120 };
const TITLE_MAX = 120;
const QUOTE_MAX = 280;
const WEBSITE_MAX = 300;

export type ParsedEndorsement =
  | { ok: true; value: EndorsementInput }
  | { ok: false; error: EndorseError };

// Control characters and invisible format characters (NUL, tab, bidi overrides, zero-width).
const HIDDEN_CHARACTER = /[\p{Cc}\p{Cf}]/u;

const fail = (error: EndorseError): ParsedEndorsement => ({ ok: false, error });

// Control and invisible format characters (a zero-width space, a line break) become spaces, then
// runs of spaces become one: a name is one line.
const clean = (text: string) =>
  text.replace(new RegExp(HIDDEN_CHARACTER, "gu"), " ").replace(/\s+/g, " ").trim();

// Counted in characters as people count them, not in UTF-16 units.
const length = (text: string) => [...text].length;

type Optional = { present: false } | { present: true; text: string } | { invalid: true };

// An optional text field: absent when missing, null or empty, invalid when it is not text.
function optional(value: unknown): Optional {
  if (value === undefined || value === null) return { present: false };
  if (typeof value !== "string") return { invalid: true };
  const text = clean(value);
  return text === "" ? { present: false } : { present: true, text };
}

// An http(s) address with a real host and no credentials, as the browser would write it.
function website(text: string): string | null {
  if (text.length > WEBSITE_MAX) return null;
  try {
    const url = new URL(text);
    const web = url.protocol === "https:" || url.protocol === "http:";
    if (!web || url.username || url.password || !url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function parseEndorsement(body: Record<string, unknown>): ParsedEndorsement {
  const { kind } = body;
  if (kind !== "organisation" && kind !== "person") return fail("allies.form.error");

  if (typeof body.name !== "string") return fail("allies.form.nameInvalid");
  const name = clean(body.name);
  if (length(name) < NAME.min || length(name) > NAME.max) return fail("allies.form.nameInvalid");

  const title = optional(body.title);
  if ("invalid" in title || (title.present && length(title.text) > TITLE_MAX)) {
    return fail("allies.form.titleInvalid");
  }

  const site = optional(body.website);
  if ("invalid" in site) return fail("allies.form.websiteInvalid");
  const href = site.present ? website(site.text) : null;
  if (site.present && href === null) return fail("allies.form.websiteInvalid");

  const quote = optional(body.quote);
  if ("invalid" in quote || (quote.present && length(quote.text) > QUOTE_MAX)) {
    return fail("allies.form.quoteInvalid");
  }

  // The address is stored as typed (lower-cased), not run through `clean`, so a control or invisible
  // format character (NUL, a bidi override, a zero-width space) in it is refused, not removed.
  if (
    typeof body.contactEmail !== "string" ||
    HIDDEN_CHARACTER.test(body.contactEmail.trim()) ||
    !isValidEmail(body.contactEmail)
  ) {
    return fail("allies.form.emailInvalid");
  }
  if (body.publishConsentVersion !== AGREEMENT_CONSENT_VERSION) {
    return fail("allies.form.consentInvalid");
  }
  // Not `isLanguage`: its `in` check also accepts "constructor" and the other inherited names.
  const language = languageCodes.find((code) => code === body.language);
  if (!language) return fail("allies.form.error");

  return {
    ok: true,
    value: {
      kind,
      name,
      ...(title.present ? { title: title.text } : {}),
      ...(href ? { website: href } : {}),
      ...(quote.present ? { quote: quote.text } : {}),
      contactEmail: normaliseEmail(body.contactEmail),
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      language,
    },
  };
}
