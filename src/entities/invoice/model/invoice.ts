const INVOICE_STATUSES = [
  "free",
  "reserved",
  "submitting",
  "paid",
  "cancelled",
] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type InvoiceTerms = {
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  accountAddress: string;
};

export type InvoiceCreateProof = {
  signature?: string;
  time?: string;
  expiresInDays?: number;
};

export type KnownInvoice = InvoiceTerms &
  InvoiceCreateProof & {
    known: true;
    expiresAt: string | undefined;
    status: InvoiceStatus;
    acceptsPayments: boolean;
  };

export type InvoiceRead = { known: false; expired: boolean } | KnownInvoice;

// NOTE: A server without invoice payments sends no status. Such an invoice reads as free and does not accept a confirmed payment.
export function readInvoiceStatus(value: unknown): InvoiceStatus {
  return INVOICE_STATUSES.find((status) => status === value) ?? "free";
}

export function isFinalInvoiceRead(read: InvoiceRead): boolean {
  return (
    !read.known || read.status === "paid" || read.status === "cancelled"
  );
}
