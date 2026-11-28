import { hmac } from "./hash";

// The one spelling of an address that is stored, hashed and compared.
export const normaliseEmail = (email: string): string => email.trim().toLowerCase();

// A shape check, not a deliverability check: something@something.tld without spaces, within the
// 254 characters an address may have. The confirmation email is the real test.
export function isValidEmail(email: string): boolean {
  const address = normaliseEmail(email);
  return address.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
}

// Makes one address one row (the unique `email_hmac` column). Keyed with EMAIL_HMAC_KEY, which
// never rotates: changing it would make every stored address look new.
export const emailHmac = (key: string, email: string): Promise<string> =>
  hmac(key, normaliseEmail(email));
