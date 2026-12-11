// The link that opens the visitor's own mail program with the recipient and the subject filled
// in. No body: the letter is copied from the page, and the site never sees what is written.
export function mailtoHref(email: string, subject: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
