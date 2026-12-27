const STORAGE_KEY = "stellar-payment-invoice-receipts-v1";

export type InvoiceReceiptStore = {
  remember: (input: { linkId: string; receiptJson: string }) => void;
  read: (linkId: string) => string | undefined;
};

function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function readAll(storage: Storage): Record<string, string> {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const records: Record<string, string> = {};
    for (const [linkId, receiptJson] of Object.entries(parsed)) {
      if (typeof receiptJson === "string" && receiptJson.length > 0) {
        records[linkId] = receiptJson;
      }
    }
    return records;
  } catch {
    return {};
  }
}

const memory = new Map<string, string>();

export function thisClientInvoiceReceiptStore(): InvoiceReceiptStore {
  const storage = browserStorage();
  if (!storage) {
    return {
      remember(input) {
        memory.set(input.linkId, input.receiptJson);
      },
      read(linkId) {
        return memory.get(linkId);
      },
    };
  }
  return {
    remember(input) {
      const records = readAll(storage);
      records[input.linkId] = input.receiptJson;
      storage.setItem(STORAGE_KEY, JSON.stringify(records));
    },
    read(linkId) {
      return readAll(storage)[linkId];
    },
  };
}
