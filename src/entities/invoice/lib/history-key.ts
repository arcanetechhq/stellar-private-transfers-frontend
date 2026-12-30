import { fromBase64Url, toBase64Url } from "./base64-url";

const ALGORITHM = "AES-GCM";
const KEY_BITS = 256;
const IV_BYTES = 12;
const SIGNATURE_BYTES = 64;
const DOMAIN = "arcane-invoice-history";

type Owned = { historyKey: CryptoKey; amountHash: string };

export function historyKeyMessage(accountAddress: string): string {
  return [
    "Unlock your Arcane payment links. Sign this only on Arcane. No transfer.",
    accountAddress,
  ].join("\n");
}

// NOTE: A wallet signs the same message with the same bytes every time, so the key can be derived again on another device.
export async function deriveHistoryKey(signature: string): Promise<CryptoKey> {
  const bytes = Uint8Array.from(
    atob(signature),
    (character) => character.codePointAt(0) ?? 0,
  );
  if (bytes.length !== SIGNATURE_BYTES) {
    throw new Error("The wallet did not return a signature.");
  }
  const secret = await crypto.subtle.importKey("raw", bytes, "HKDF", false, [
    "deriveKey",
  ]);
  const encoder = new TextEncoder();
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(DOMAIN),
      info: encoder.encode("owner-key"),
    },
    secret,
    { name: ALGORITHM, length: KEY_BITS },
    false,
    ["encrypt", "decrypt"],
  );
}

function encryption(iv: Uint8Array<ArrayBuffer>, amountHash: string) {
  const additionalData = new TextEncoder().encode(
    JSON.stringify([DOMAIN, amountHash]),
  );
  return { name: ALGORITHM, iv, additionalData };
}

export async function sealOwnerKey(
  input: Owned & { key: string },
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    encryption(iv, input.amountHash),
    input.historyKey,
    fromBase64Url(input.key),
  );
  return toBase64Url(new Uint8Array([...iv, ...new Uint8Array(ciphertext)]));
}

export async function openOwnerKey(
  input: Owned & { ownerKey: string },
): Promise<string | undefined> {
  try {
    const box = fromBase64Url(input.ownerKey);
    const key = await crypto.subtle.decrypt(
      encryption(box.slice(0, IV_BYTES), input.amountHash),
      input.historyKey,
      box.slice(IV_BYTES),
    );
    return toBase64Url(new Uint8Array(key));
  } catch {
    return undefined;
  }
}
