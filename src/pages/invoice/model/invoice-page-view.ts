import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";

export type InvoicePageView =
  | { heading: "Unknown invoice" }
  | {
      heading: "Invoice";
      asset: string;
      amount: string;
      description: string;
      addressReveal: boolean;
    };

export function invoicePageView(read: InvoiceRead): InvoicePageView {
  if (!read.known) {
    return { heading: "Unknown invoice" };
  }
  return {
    heading: "Invoice",
    asset: read.asset,
    amount: read.amount,
    description: read.description,
    addressReveal: read.addressReveal,
  };
}
