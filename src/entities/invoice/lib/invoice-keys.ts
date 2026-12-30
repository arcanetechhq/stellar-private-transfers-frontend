const STORAGE_KEY = "stellar-payment-invoice-keys-v1";

const memory = new Map<string, string>();

function storedKeys(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(
      globalThis.localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    return typeof parsed === "object" && parsed !== null ? { ...parsed } : {};
  } catch {
    return {};
  }
}

export function listInvoiceIds(): string[] {
  return Object.keys(storedKeys());
}

// NOTE: The server never has the key, so a browser that forgets it needs the full link again.
export function readInvoiceKey(invoiceId: string): string | undefined {
  const stored = memory.get(invoiceId) ?? storedKeys()[invoiceId];
  return typeof stored === "string" ? stored : undefined;
}

export function rememberInvoiceKey(invoiceId: string, key: string): void {
  if (readInvoiceKey(invoiceId) === key) {
    return;
  }
  memory.set(invoiceId, key);
  try {
    globalThis.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...storedKeys(), [invoiceId]: key }),
    );
  } catch {
    return;
  }
}
