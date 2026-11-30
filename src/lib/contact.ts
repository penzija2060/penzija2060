// A `mailto:` link to `address`, with an optional subject. The subject is percent-encoded (spaces
// as `%20`, which every mail client reads, not `+`, which some read literally). The address keeps
// its `@` and its `+`, and anything that could start a second header (`?`, `&`, a space) is
// encoded, so a configured address can never add a recipient or a body.
export function mailto(address: string, subject?: string): string {
  const to = encodeURIComponent(address.trim()).replaceAll("%40", "@");
  return subject ? `mailto:${to}?subject=${encodeURIComponent(subject)}` : `mailto:${to}`;
}
