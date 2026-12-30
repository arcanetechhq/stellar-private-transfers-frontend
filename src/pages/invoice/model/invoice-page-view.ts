import type { InvoiceRead, KnownInvoice } from "@/entities/invoice";

export type InvoicePageView =
  | {
      heading:
        | "Unknown invoice"
        | "Locked invoice";
    }
  | { heading: "Expired invoice"; invoice?: KnownInvoice }
  | { heading: "Cancelled invoice"; invoice: KnownInvoice }
  | { heading: "Paid invoice"; invoice: KnownInvoice | undefined }
  | { heading: "Invoice"; invoice: KnownInvoice };

export function invoicePageView(read: InvoiceRead): InvoicePageView {
  if ("isLocked" in read) {
    return read.isPaid
      ? { heading: "Paid invoice", invoice: undefined }
      : { heading: "Locked invoice" };
  }
  if (!read.known) {
    return read.expired
      ? {
          heading: "Expired invoice",
          ...(read.invoice ? { invoice: read.invoice } : {}),
        }
      : { heading: "Unknown invoice" };
  }
  if (read.status === "cancelled") {
    return { heading: "Cancelled invoice", invoice: read };
  }
  return read.status === "paid"
    ? { heading: "Paid invoice", invoice: read }
    : { heading: "Invoice", invoice: read };
}
