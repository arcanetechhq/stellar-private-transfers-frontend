import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";

export type InvoicePageView =
  | { heading: "Unknown invoice" }
  | { heading: "Expired invoice" }
  | {
      heading: "Invoice";
      asset: string;
      amount: string;
      description: string;
      addressReveal: boolean;
      accountAddress: string;
      expiresAt: string | undefined;
    };

export function invoicePageView(read: InvoiceRead): InvoicePageView {
  if (!read.known) {
    return {
      heading: read.expired ? "Expired invoice" : "Unknown invoice",
    };
  }
  return {
    heading: "Invoice",
    asset: read.asset,
    amount: read.amount,
    description: read.description,
    addressReveal: read.addressReveal,
    accountAddress: read.accountAddress,
    expiresAt: read.expiresAt,
  };
}
