import { invoiceReference } from "@/shared/lib/invoice/invoice-reference";
import { thisClientInvoiceReceiptStore } from "@/shared/lib/invoice/invoice-receipt-store";

const REVOKE_MS = 0;

export function paymentLinkIdFromUrl(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    return parts.at(-1) ?? "";
  } catch {
    return "";
  }
}

export function downloadPaidInvoiceReceipt(linkId: string): void {
  const receiptJson = thisClientInvoiceReceiptStore().read(linkId);
  if (!receiptJson) {
    throw new Error("receiptMissing");
  }
  const file = new Blob([receiptJson], { type: "application/json" });
  const href = URL.createObjectURL(file);
  try {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `Arcane-Pay-${invoiceReference(linkId)}.json`;
    anchor.click();
  } finally {
    globalThis.setTimeout(() => URL.revokeObjectURL(href), REVOKE_MS);
  }
}
