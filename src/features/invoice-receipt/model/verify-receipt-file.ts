import {
  type InvoiceReceipt,
  MAX_INVOICE_RECEIPT_BYTES,
  readInvoiceReceipt,
} from "@/entities/invoice";

export type ReceiptFileProblem =
  | "receiptInvalid"
  | "receiptTooLarge"
  | "receiptOtherInvoice"
  | "receiptUnchecked";

async function readReceiptFile(
  file: Blob,
): Promise<InvoiceReceipt | undefined> {
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    return readInvoiceReceipt(JSON.parse(content));
  } catch {
    return undefined;
  }
}

// NOTE: The server checks the parsed receipt, not the file, so the page shows exactly the fields that were checked.
export async function verifyReceiptFile(input: {
  file: Blob;
  invoiceId: string;
  verify: (receipt: InvoiceReceipt) => Promise<boolean>;
}): Promise<{ receipt: InvoiceReceipt } | { problem: ReceiptFileProblem }> {
  if (input.file.size > MAX_INVOICE_RECEIPT_BYTES) {
    return { problem: "receiptTooLarge" };
  }
  const receipt = await readReceiptFile(input.file);
  if (!receipt) {
    return { problem: "receiptInvalid" };
  }
  if (receipt.invoice.invoiceId !== input.invoiceId) {
    return { problem: "receiptOtherInvoice" };
  }
  try {
    return (await input.verify(receipt))
      ? { receipt }
      : { problem: "receiptInvalid" };
  } catch {
    return { problem: "receiptUnchecked" };
  }
}
