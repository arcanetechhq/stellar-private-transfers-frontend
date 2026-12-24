export type InvoiceOutgoingPayment = {
  invoiceId: string;
  linkId: string;
  paymentLinkUrl: string;
  amount: string;
  asset: string;
};

export type InvoiceOutgoingPaymentsStore = {
  remember: (payment: InvoiceOutgoingPayment) => void;
  latestForInvoice: (invoiceId: string) => InvoiceOutgoingPayment | undefined;
  earlierForInvoice: (invoiceId: string) => InvoiceOutgoingPayment[];
};

export type InvoiceOutgoingPaymentsStorage = {
  getItem: (key: string) => string | undefined;
  setItem: (key: string, value: string) => void;
};

const STORAGE_KEY = "stellar-payment-invoice-outgoing-v1";

function isPayment(value: unknown): value is InvoiceOutgoingPayment {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const payment = value as Record<string, unknown>;
  return (
    typeof payment.invoiceId === "string" &&
    payment.invoiceId.length > 0 &&
    typeof payment.linkId === "string" &&
    payment.linkId.length > 0 &&
    typeof payment.paymentLinkUrl === "string" &&
    typeof payment.amount === "string" &&
    typeof payment.asset === "string"
  );
}

function readAll(
  storage: InvoiceOutgoingPaymentsStorage,
): InvoiceOutgoingPayment[] {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isPayment);
  } catch {
    return [];
  }
}

export function createMemoryInvoiceOutgoingPaymentsStore(): InvoiceOutgoingPaymentsStore {
  const payments: InvoiceOutgoingPayment[] = [];
  return {
    remember(payment) {
      payments.push({ ...payment });
    },
    latestForInvoice(invoiceId) {
      const matched = payments.filter((item) => item.invoiceId === invoiceId);
      return matched.length > 0 ? { ...matched.at(-1)! } : undefined;
    },
    earlierForInvoice(invoiceId) {
      const matched = payments.filter((item) => item.invoiceId === invoiceId);
      return matched.slice(0, -1).map((item) => ({ ...item }));
    },
  };
}

export function invoiceOutgoingPayments(
  storage: InvoiceOutgoingPaymentsStorage,
): InvoiceOutgoingPaymentsStore {
  return {
    remember(payment) {
      const payments = readAll(storage);
      payments.push({ ...payment });
      storage.setItem(STORAGE_KEY, JSON.stringify(payments));
    },
    latestForInvoice(invoiceId) {
      const matched = readAll(storage).filter(
        (item) => item.invoiceId === invoiceId,
      );
      return matched.length > 0 ? { ...matched.at(-1)! } : undefined;
    },
    earlierForInvoice(invoiceId) {
      const matched = readAll(storage).filter(
        (item) => item.invoiceId === invoiceId,
      );
      return matched.slice(0, -1).map((item) => ({ ...item }));
    },
  };
}

const sessionStore = createMemoryInvoiceOutgoingPaymentsStore();

function browserStorage(): InvoiceOutgoingPaymentsStorage | undefined {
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
    };
  } catch {
    return undefined;
  }
}

export function thisClientInvoiceOutgoingPayments(): InvoiceOutgoingPaymentsStore {
  const storage = browserStorage();
  return storage ? invoiceOutgoingPayments(storage) : sessionStore;
}

export type InvoicePayerPaymentsView = {
  latest?: {
    paymentLinkUrl: string;
    linkId: string;
  };
  earlierCollapsed: Array<{ linkId: string; paymentLinkUrl: string }>;
};

export function invoicePayerPaymentsView(input: {
  invoiceId: string;
  store: InvoiceOutgoingPaymentsStore;
}): InvoicePayerPaymentsView {
  const latest = input.store.latestForInvoice(input.invoiceId);
  const earlier = input.store.earlierForInvoice(input.invoiceId);
  return {
    ...(latest
      ? {
          latest: {
            paymentLinkUrl: latest.paymentLinkUrl,
            linkId: latest.linkId,
          },
        }
      : {}),
    earlierCollapsed: earlier.map((item) => ({
      linkId: item.linkId,
      paymentLinkUrl: item.paymentLinkUrl,
    })),
  };
}
