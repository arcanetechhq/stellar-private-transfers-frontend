import type { InvoicePayLock } from "./invoice-pay-lock";

export type InvoicePayLockStorage = {
  getItem: (key: string) => string | undefined;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

const STORAGE_KEY_PREFIX = "stellar-payment-invoice-pay-lock-v1:";

function storageKey(invoiceId: string): string {
  return `${STORAGE_KEY_PREFIX}${invoiceId}`;
}

export type PersistedInvoicePayAttempt = {
  lock: InvoicePayLock;
  paymentLinkId?: string;
  commitment?: string;
  txId?: string;
  escrowNonce?: string;
  payeeAccountAddress?: string;
  amount?: string;
  asset?: string;
  revealOn?: boolean;
};

function isPersistedAttempt(value: unknown): value is PersistedInvoicePayAttempt {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const attempt = value as Record<string, unknown>;
  return attempt.lock === "idle" || attempt.lock === "locked";
}

export function readPersistedInvoicePayLock(
  invoiceId: string,
  storage: InvoicePayLockStorage,
): PersistedInvoicePayAttempt | undefined {
  const raw = storage.getItem(storageKey(invoiceId));
  if (!raw) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return isPersistedAttempt(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function writePersistedInvoicePayLock(
  invoiceId: string,
  attempt: PersistedInvoicePayAttempt,
  storage: InvoicePayLockStorage,
): void {
  storage.setItem(storageKey(invoiceId), JSON.stringify(attempt));
}

export function clearPersistedInvoicePayLock(
  invoiceId: string,
  storage: InvoicePayLockStorage,
): void {
  storage.removeItem(storageKey(invoiceId));
}

export function browserInvoicePayLockStorage(): InvoicePayLockStorage | undefined {
  try {
    const storage = globalThis.localStorage;
    if (!storage) {
      return undefined;
    }
    return {
      getItem(key) {
        return storage.getItem(key) ?? undefined;
      },
      setItem(key, value) {
        storage.setItem(key, value);
      },
      removeItem(key) {
        storage.removeItem(key);
      },
    };
  } catch {
    return undefined;
  }
}
