// The part of a website's address a visitor reads: `https://www.primer.example/about` is
// "primer.example". An address that does not parse, or has no host, is shown as it is.
export function displayHost(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "") || website;
  } catch {
    return website;
  }
}

// Only a web address is made a link: the page never gives the browser a `javascript:`, `data:` or
// any other scheme to follow, whatever the table holds.
export const isWebAddress = (website: string): boolean => /^https?:\/\//i.test(website);
