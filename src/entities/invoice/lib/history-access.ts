import { deriveHistoryKey, historyKeyMessage } from "./history-key";
import { signInvoiceMessage } from "./sign-invoice-message";

// NOTE: The server takes a signed request for five minutes. The proof is dropped earlier, so it does not expire on the way.
const PROOF_LIFETIME_MS = 240_000;

export type HistoryProof = {
  accountAddress: string;
  time: string;
  signature: string;
};

const keys = new Map<string, Promise<CryptoKey>>();
const proofs = new Map<string, HistoryProof>();

export function historyProofMessage(input: {
  accountAddress: string;
  time: string;
}): string {
  return ["invoice-history", input.accountAddress, input.time].join("\n");
}

export function historyKeyFor(accountAddress: string): Promise<CryptoKey> {
  const known = keys.get(accountAddress);
  if (known) {
    return known;
  }
  const derived = signInvoiceMessage({
    accountAddress,
    message: historyKeyMessage(accountAddress),
  }).then(deriveHistoryKey);
  keys.set(accountAddress, derived);
  derived.catch(() => keys.delete(accountAddress));
  return derived;
}

export function freshHistoryProof(
  accountAddress: string,
): HistoryProof | undefined {
  const proof = proofs.get(accountAddress);
  const age = proof ? Date.now() - Date.parse(proof.time) : PROOF_LIFETIME_MS;
  return age < PROOF_LIFETIME_MS ? proof : undefined;
}

export async function historyProofFor(
  accountAddress: string,
): Promise<HistoryProof> {
  const known = freshHistoryProof(accountAddress);
  if (known) {
    return known;
  }
  const time = new Date().toISOString();
  const signature = await signInvoiceMessage({
    accountAddress,
    message: historyProofMessage({ accountAddress, time }),
  });
  const proof = { accountAddress, time, signature };
  proofs.set(accountAddress, proof);
  return proof;
}
