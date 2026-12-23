import { randomBytes } from "node:crypto";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** Short, URL-safe, unambiguous ids. `size` 10 ≈ 50 bits, 22 ≈ 110 bits. */
export const newId = (size = 12): string => {
  const bytes = randomBytes(size);
  let out = "";
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length];
  return out;
};

/** Table QR tokens must be unguessable: they are the guest's only credential. */
export const newToken = () => newId(22);
