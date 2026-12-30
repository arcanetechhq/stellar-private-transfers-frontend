import { deriveHistoryKey, historyKeyMessage } from "./history-key";
import {
  clearStoredSession,
  type HistorySession,
  readStoredSession,
  saveStoredSession,
} from "./history-session-store";
import { signInvoiceMessage } from "./sign-invoice-message";

// NOTE: The server takes a signed request for an hour. The session ends earlier, so it does not expire on the way.
const SESSION_MS = 3_300_000;

export type HistoryProof = {
  accountAddress: string;
  time: string;
  signature: string;
};

const keys = new Map<string, Promise<CryptoKey>>();
let current: HistorySession | undefined;

export function historyProofMessage(input: {
  accountAddress: string;
  time: string;
}): string {
  return ["invoice-history", input.accountAddress, input.time].join("\n");
}

function isLive(
  session: HistorySession | undefined,
  accountAddress: string,
): session is HistorySession {
  return (
    session?.proof.accountAddress === accountAddress &&
    session.expires > Date.now()
  );
}

export async function resumeHistorySession(
  accountAddress: string,
): Promise<HistorySession | undefined> {
  if (isLive(current, accountAddress)) {
    return current;
  }
  const stored = await readStoredSession();
  if (isLive(stored, accountAddress)) {
    current = stored;
    return stored;
  }
  return undefined;
}

function signedKey(accountAddress: string): Promise<CryptoKey> {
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

export async function historyKeyFor(
  accountAddress: string,
): Promise<CryptoKey> {
  const session = await resumeHistorySession(accountAddress);
  return session?.historyKey ?? signedKey(accountAddress);
}

export async function openHistorySession(
  accountAddress: string,
): Promise<HistorySession> {
  const resumed = await resumeHistorySession(accountAddress);
  if (resumed) {
    return resumed;
  }
  const historyKey = await signedKey(accountAddress);
  const time = new Date().toISOString();
  const signature = await signInvoiceMessage({
    accountAddress,
    message: historyProofMessage({ accountAddress, time }),
  });
  const session = {
    proof: { accountAddress, time, signature },
    historyKey,
    expires: Date.parse(time) + SESSION_MS,
  };
  current = session;
  await saveStoredSession(session);
  return session;
}

export async function clearHistorySession(): Promise<void> {
  current = undefined;
  keys.clear();
  await clearStoredSession();
}
