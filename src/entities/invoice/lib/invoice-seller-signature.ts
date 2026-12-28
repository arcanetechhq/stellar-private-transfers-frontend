import { invoiceCreateProofMessage } from "../api/invoice-api";

const SIGNED_MESSAGE_PREFIX = "Stellar Signed Message:\n";
const SIGNATURE_BYTES = 64;

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return new Uint8Array(digest);
}

function signatureBytes(signature: string): Uint8Array | undefined {
  try {
    const bytes = Uint8Array.from(atob(signature), (character) =>
      character.codePointAt(0) ?? 0,
    );
    return bytes.length === SIGNATURE_BYTES ? bytes : undefined;
  } catch {
    return undefined;
  }
}

export async function invoiceSellerSignatureHolds(input: {
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
}): Promise<boolean> {
  const signature = signatureBytes(input.signature);
  if (!signature) {
    return false;
  }
  try {
    const { Keypair } = await import("@stellar/stellar-sdk");
    const signer = Keypair.fromPublicKey(input.accountAddress);
    const message = invoiceCreateProofMessage({
      accountAddress: input.accountAddress,
      asset: input.asset,
      amount: input.amount,
      description: input.description,
      addressReveal: input.addressReveal,
      expiresInDays: input.expiresInDays,
      time: input.time,
    });
    const raw = new TextEncoder().encode(message);
    const prefixed = new TextEncoder().encode(
      `${SIGNED_MESSAGE_PREFIX}${message}`,
    );
    const digest = await sha256(prefixed);
    return (
      signer.verify(raw, signature) ||
      signer.verify(prefixed, signature) ||
      signer.verify(digest, signature)
    );
  } catch {
    return false;
  }
}
