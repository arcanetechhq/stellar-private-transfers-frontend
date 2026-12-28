import type { InvoiceRead, KnownInvoice } from "@/entities/invoice";

export type InvoicePageView =
  | {
      heading:
        | "Unknown invoice"
        | "Expired invoice"
        | "Cancelled invoice"
        | "Locked invoice";
    }
  | { heading: "Paid invoice"; invoice: KnownInvoice | undefined }
  | { heading: "Invoice"; invoice: KnownInvoice };

export function invoicePageView(read: InvoiceRead): InvoicePageView {
  if ("isLocked" in read) {
    return read.isPaid
      ? { heading: "Paid invoice", invoice: undefined }
      : { heading: "Locked invoice" };
  }
  if (!read.known) {
    return { heading: read.expired ? "Expired invoice" : "Unknown invoice" };
  }
  if (read.status === "cancelled") {
    return { heading: "Cancelled invoice" };
  }
  return read.status === "paid"
    ? { heading: "Paid invoice", invoice: read }
    : { heading: "Invoice", invoice: read };
}
