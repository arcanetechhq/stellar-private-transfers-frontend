export type SentPayment = {
  transactionId: string;
  escrowNonce?: string;
  paymentLinkUrl?: string;
};

// NOTE: The payment has started and its result is not known yet. While this record exists, the page must not offer to pay again.
export type UnsettledPayment = {
  walletPublicKey: string;
  operationId: string;
  escrowNonce?: string;
};

export type PaymentRecord = {
  payeeAccountAddress?: string | undefined;
  operationId?: string;
  sent?: SentPayment;
  unsettled?: UnsettledPayment | undefined;
};

export type PaymentRecords = {
  read: (invoiceId: string) => PaymentRecord;
  remember: (invoiceId: string, record: PaymentRecord) => void;
};

type RecordStorage = {
  getItem: (key: string) => string | null | undefined;
  setItem: (key: string, value: string) => void;
};

const STORAGE_KEY = "stellar-payment-invoice-payments-v1";

const memory = new Map<string, string>();
const memoryStorage: RecordStorage = {
  getItem: (key) => memory.get(key),
  setItem: (key, value) => {
    memory.set(key, value);
  },
};

function isRecordMap(value: unknown): value is Record<string, PaymentRecord> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAll(storage: RecordStorage): Record<string, PaymentRecord> {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}");
    return isRecordMap(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

// NOTE: The server owns the state of an invoice. This record only lets the payer fetch a receipt without a second signature and see a payment the server cannot confirm yet.
export function paymentRecords(storage: RecordStorage): PaymentRecords {
  return {
    read: (invoiceId) => readAll(storage)[invoiceId] ?? {},
    remember: (invoiceId, record) => {
      const records = readAll(storage);
      records[invoiceId] = { ...records[invoiceId], ...record };
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(records));
      } catch {
        memoryStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      }
    },
  };
}

export function thisClientPaymentRecords(): PaymentRecords {
  try {
    return paymentRecords(globalThis.localStorage ?? memoryStorage);
  } catch {
    return paymentRecords(memoryStorage);
  }
}
