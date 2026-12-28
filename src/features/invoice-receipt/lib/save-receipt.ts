import {
  type InvoiceReceiptFile,
  invoiceReference,
  serializeInvoiceReceipt,
} from "@/entities/invoice";

const REVOKE_MS = 0;

export function saveReceipt(receipt: InvoiceReceiptFile): void {
  const file = new Blob([serializeInvoiceReceipt(receipt)], {
    type: "application/json",
  });
  const href = URL.createObjectURL(file);
  try {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `Arcane-Pay-${invoiceReference(receipt.invoice.invoiceId)}.json`;
    anchor.click();
  } finally {
    globalThis.setTimeout(() => URL.revokeObjectURL(href), REVOKE_MS);
  }
}
