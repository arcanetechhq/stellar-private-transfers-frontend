import type { InvoiceRead, KnownInvoice } from "@/entities/invoice";

export type InvoicePageView =
  | { heading: "Unknown invoice" | "Expired invoice" | "Cancelled invoice" }
  | { heading: "Paid invoice"; invoice: KnownInvoice }
  | { heading: "Invoice"; invoice: KnownInvoice };

export function invoicePageView(read: InvoiceRead): InvoicePageView {
  if (!read.known) {
    return { heading: read.expired ? "Expired invoice" : "Unknown invoice" };
  }
  if (read.status === "cancelled") {
    return { heading: "Cancelled invoice" };
  }
  return {
    heading: read.status === "paid" ? "Paid invoice" : "Invoice",
    invoice: read,
  };
}
