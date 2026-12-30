import {
  type InvoiceReceipt,
  type InvoiceReceiptFile,
  MAX_INVOICE_RECEIPT_BYTES,
  readInvoiceReceiptFile,
  termsMatchHashes,
} from "@/entities/invoice";

export type ReceiptFileProblem =
  | "receiptInvalid"
  | "receiptTooLarge"
  | "receiptOtherInvoice"
  | "receiptUnchecked";

async function readReceiptFile(
  file: Blob,
): Promise<InvoiceReceiptFile | undefined> {
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    return readInvoiceReceiptFile(JSON.parse(content));
  } catch {
    return undefined;
  }
}

// NOTE: The page shows exactly the fields that were checked: the server checks the parsed receipt, and the terms are compared here with the hashes in it. The server never gets the terms.
export async function verifyReceiptFile(input: {
  file: Blob;
  invoiceId: string | undefined;
  verify: (receipt: InvoiceReceipt) => Promise<boolean>;
}): Promise<{ receipt: InvoiceReceiptFile } | { problem: ReceiptFileProblem }> {
  if (input.file.size > MAX_INVOICE_RECEIPT_BYTES) {
    return { problem: "receiptTooLarge" };
  }
  const receipt = await readReceiptFile(input.file);
  if (!receipt) {
    return { problem: "receiptInvalid" };
  }
  if (input.invoiceId && receipt.invoice.invoiceId !== input.invoiceId) {
    return { problem: "receiptOtherInvoice" };
  }
  const { terms, ...signed } = receipt;
  if (!(await termsMatchHashes(terms, signed.invoice))) {
    return { problem: "receiptInvalid" };
  }
  try {
    return (await input.verify(signed))
      ? { receipt }
      : { problem: "receiptInvalid" };
  } catch {
    return { problem: "receiptUnchecked" };
  }
}
