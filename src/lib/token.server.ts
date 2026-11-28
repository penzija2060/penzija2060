// A token is 32 random bytes as 64 hex characters, from the platform's CSPRNG (Web Crypto, so it
// also runs on Cloudflare Workers). Only its SHA-256 is ever stored.
export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// What a token looks like on the way in, so junk is rejected before it is hashed or queried.
export const TOKEN_PATTERN = /^[0-9a-f]{64}$/;
