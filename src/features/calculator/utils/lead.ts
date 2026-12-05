// An assumption opens with its subject: "Придонес за вториот столб: 6% …", "Today's asset fee:
// 0.36% …". The page sets that first clause in bold so the list can be scanned. The split is by
// punctuation, never by rewording: `lead + rest` is always the original text.
//
// The clause ends at the first colon (when one comes early and not inside brackets), else at the first comma, semicolon or
// opening bracket; a text with none of them has no lead.
const MAX_LEAD = 70;

export function splitLead(text: string): { lead: string; rest: string } {
  const colon = text.indexOf(":");
  if (colon > 0 && colon < MAX_LEAD && !text.slice(0, colon).includes("(")) {
    return { lead: text.slice(0, colon + 1), rest: text.slice(colon + 1) };
  }
  const match = /^.{8,70}?(?=[,;]| \()/.exec(text);
  if (match) return { lead: match[0], rest: text.slice(match[0].length) };
  return { lead: "", rest: text };
}
