import { z } from "zod";
import { openedTermsSchema } from "../lib/sealed-terms";

const RECEIPT_VERSION = 2;
const RECEIPT_INDENT = 2;
export const MAX_INVOICE_RECEIPT_BYTES = 32_768;

const receiptSchema = z.object({
  version: z.literal(RECEIPT_VERSION),
  network: z.string().min(1),
  pool: z.string().min(1),
  invoice: z.object({
    invoiceId: z.string().min(1),
    accountAddress: z.string().min(1),
    asset: z.string().min(1),
    amountHash: z.string().min(1),
    descriptionHash: z.string().min(1),
    addressReveal: z.boolean(),
    expiresInDays: z.number(),
    time: z.string().min(1),
    signature: z.string().min(1),
  }),
  payment: z.object({
    transactionHash: z.string().min(1),
    ledger: z.number(),
    settledAt: z.string().datetime(),
    commitment: z.string().min(1),
    payerAddress: z.string().min(1).optional(),
  }),
  server: z.object({
    keyId: z.string().min(1),
    signature: z.string().min(1),
  }),
});

const receiptFileSchema = receiptSchema.extend({ terms: openedTermsSchema });

export type InvoiceReceipt = z.infer<typeof receiptSchema>;

// NOTE: The server signs only the hashes of the terms. The file adds the terms, so its reader can see and check them.
export type InvoiceReceiptFile = z.infer<typeof receiptFileSchema>;

export function readInvoiceReceipt(value: unknown): InvoiceReceipt | undefined {
  return receiptSchema.safeParse(value).data;
}

export function readInvoiceReceiptFile(
  value: unknown,
): InvoiceReceiptFile | undefined {
  return receiptFileSchema.safeParse(value).data;
}

export function serializeInvoiceReceipt(receipt: InvoiceReceiptFile): string {
  return `${JSON.stringify(receipt, undefined, RECEIPT_INDENT)}\n`;
}
