// Password hashing for the review accounts, with Web Crypto only, so the same code runs in Node
// (the CLI, the tests) and on EAS Hosting (the website's server).
//
// PBKDF2-SHA256 at 100,000 rounds: Cloudflare Workers, which EAS Hosting runs on, refuse more. The
// stored form is "pbkdf2$<iterations>$<salt hex>$<hash hex>", and each hash is verified with its
// own iteration count, so the count can change without locking anyone out.

export const ITERATIONS = 100_000;
const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const fromHex = (hex: string) =>
  new Uint8Array((hex.match(/../g) ?? []).map((pair) => Number.parseInt(pair, 16)));

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(await derive(password, salt, ITERATIONS))}`;
}

/** Whether `password` is the one `stored` was made from. A malformed `stored` is just "no". */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, hash] = stored.split("$");
  const rounds = Number(iterations);
  if (scheme !== "pbkdf2" || !salt || !hash || !Number.isInteger(rounds) || rounds < 1) {
    return false;
  }
  const actual = await derive(password, fromHex(salt), rounds);
  const expected = fromHex(hash);
  // Constant time: the comparison does not stop at the first byte that differs.
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i += 1) difference |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
  return difference === 0;
}

// Letters and digits that cannot be mistaken for one another (no 0/o, 1/l/i).
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
// The largest multiple of the alphabet's length a byte can reach: a byte above it is drawn again,
// so every character is equally likely.
const UNBIASED_BELOW = 256 - (256 % ALPHABET.length);

/**
 * A one-time password a person can read out and type: four groups of five characters, about 99
 * bits. Printed once by the CLI; only its hash is stored.
 */
export function generatePassword(): string {
  const characters: string[] = [];
  while (characters.length < 20) {
    for (const byte of crypto.getRandomValues(new Uint8Array(32))) {
      if (byte < UNBIASED_BELOW && characters.length < 20) {
        characters.push(ALPHABET.charAt(byte % ALPHABET.length));
      }
    }
  }
  return [0, 5, 10, 15].map((start) => characters.slice(start, start + 5).join("")).join("-");
}
