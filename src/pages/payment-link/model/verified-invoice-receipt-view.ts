import type { InvoiceReceiptJson } from "@/shared/lib/invoice/invoice-receipt-json";
import type { InvoiceReceiptPage } from "./private-payment-link-view";

export function verifiedInvoiceReceiptView(
  receipt: InvoiceReceiptJson,
): InvoiceReceiptPage {
  return {
    heading: "Receipt",
    asset: receipt.display.asset,
    amount: receipt.display.amount,
    invoiceId: receipt.invoice.invoiceId,
    paymentLinkId: receipt.display.paymentLinkId,
    showRead: false,
    showReceive: false,
    spent: false,
    payment: { status: "file" },
    ...(receipt.display.revealedAccountAddress
      ? { revealedAccountAddress: receipt.display.revealedAccountAddress }
      : {}),
  };
}
