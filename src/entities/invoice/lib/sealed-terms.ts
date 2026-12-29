import { z } from "zod";

const ALGORITHM = "AES-GCM";
const KEY_BYTES = 32;
const SALT_BYTES = 32;
const IV_BYTES = 12;
const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;
const AMOUNT_DOMAIN = "arcane-invoice-amount";
const DESCRIPTION_DOMAIN = "arcane-invoice-description";
const PARTIES_DOMAIN = "arcane-invoice-parties";
const KEY_PATTERN = /^[\w-]{43}$/u;

export const openedTermsSchema = z.object({
  amount: z.string().min(1),
  description: z.string(),
  amountSalt: z.string().min(1),
  descriptionSalt: z.string().min(1),
});

export type OpenedTerms = z.infer<typeof openedTermsSchema>;
export type TermHashes = { amountHash: string; descriptionHash: string };
export type SealedTerms = TermHashes & { sealedTerms: string };
export type InvoiceParties = { accountAddress: string; asset: string };

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(length));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) =>
    byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, "0"),
  ).join("");
}

function toBase64Url(bytes: Uint8Array): string {
  const text = Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
  return btoa(text)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(
    atob(text.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.codePointAt(0) ?? 0,
  );
}

async function hashTerm(...parts: string[]): Promise<string> {
  const text = new TextEncoder().encode(JSON.stringify(parts));
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", text)));
}

function importKey(bytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", bytes, ALGORITHM, false, [
    "encrypt",
    "decrypt",
  ]);
}

// NOTE: The payee and the asset are not secret, but the key in the link authenticates them. A server cannot move the terms to another account.
function encryption(
  iv: Uint8Array<ArrayBuffer>,
  parties: InvoiceParties,
): AesGcmParams {
  const { accountAddress, asset } = parties;
  const additionalData = new TextEncoder().encode(
    JSON.stringify([PARTIES_DOMAIN, accountAddress, asset]),
  );
  return { name: ALGORITHM, iv, additionalData };
}

export function isInvoiceKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export async function hashTerms(terms: OpenedTerms): Promise<TermHashes> {
  return {
    amountHash: await hashTerm(AMOUNT_DOMAIN, terms.amountSalt, terms.amount),
    descriptionHash: await hashTerm(
      DESCRIPTION_DOMAIN,
      terms.descriptionSalt,
      terms.description,
    ),
  };
}

export async function termsMatchHashes(
  terms: OpenedTerms,
  expected: TermHashes,
): Promise<boolean> {
  const { amountHash, descriptionHash } = await hashTerms(terms);
  return (
    amountHash === expected.amountHash &&
    descriptionHash === expected.descriptionHash
  );
}

export async function sealTerms(
  input: InvoiceParties & { amount: string; description: string },
): Promise<{ key: string; sealed: SealedTerms }> {
  const terms: OpenedTerms = {
    amount: input.amount,
    description: input.description,
    amountSalt: toHex(randomBytes(SALT_BYTES)),
    descriptionSalt: toHex(randomBytes(SALT_BYTES)),
  };
  const key = randomBytes(KEY_BYTES);
  const iv = randomBytes(IV_BYTES);
  const ciphertext = await crypto.subtle.encrypt(
    encryption(iv, input),
    await importKey(key),
    new TextEncoder().encode(JSON.stringify(terms)),
  );
  const box = new Uint8Array([...iv, ...new Uint8Array(ciphertext)]);
  return {
    key: toBase64Url(key),
    sealed: { sealedTerms: toBase64Url(box), ...(await hashTerms(terms)) },
  };
}

// NOTE: The payee signs the hashes and not the ciphertext. Terms with other hashes were never signed, so they do not open.
export async function openTerms(
  sealed: SealedTerms & InvoiceParties,
  key: string,
): Promise<OpenedTerms | undefined> {
  if (!isInvoiceKey(key)) {
    return undefined;
  }
  try {
    const box = fromBase64Url(sealed.sealedTerms);
    const plain = await crypto.subtle.decrypt(
      encryption(box.slice(0, IV_BYTES), sealed),
      await importKey(fromBase64Url(key)),
      box.slice(IV_BYTES),
    );
    const terms = openedTermsSchema.parse(
      JSON.parse(new TextDecoder().decode(plain)),
    );
    return (await termsMatchHashes(terms, sealed)) ? terms : undefined;
  } catch {
    return undefined;
  }
}
