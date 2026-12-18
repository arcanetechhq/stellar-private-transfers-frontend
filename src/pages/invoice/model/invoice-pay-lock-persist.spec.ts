import {
  clearPersistedInvoicePayLock,
  readPersistedInvoicePayLock,
  writePersistedInvoicePayLock,
  type InvoicePayLockStorage,
} from "./invoice-pay-lock-persist";

function memoryStorage(): InvoicePayLockStorage & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key) {
      return store.get(key);
    },
    setItem(key, value) {
      store.set(key, value);
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function expectAReloadKeepsPayLockedAfterASuccessfulPayment(): void {
  const storage = memoryStorage();
  const invoiceId = "invoice-persist-1";
  writePersistedInvoicePayLock(invoiceId, { lock: "locked" }, storage);
  expect(readPersistedInvoicePayLock(invoiceId, storage)).toEqual({
    lock: "locked",
  });
  clearPersistedInvoicePayLock(invoiceId, storage);
  expect(readPersistedInvoicePayLock(invoiceId, storage)).toBeUndefined();
}

describe("invoice pay lock persist", () => {
  it(
    "keeps Pay locked across a reload of this client after the payment succeeded",
    expectAReloadKeepsPayLockedAfterASuccessfulPayment,
  );
});
