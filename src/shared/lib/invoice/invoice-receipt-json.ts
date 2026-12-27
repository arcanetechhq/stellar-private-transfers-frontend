export const INVOICE_RECEIPT_VERSION = 1;
export const MAX_INVOICE_RECEIPT_BYTES = 32_768;

export type InvoiceReceiptInvoice = {
  invoiceId: string;
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
  expiresAt?: string;
};

export type InvoiceReceiptEvidence = {
  txId: string;
  ledger: number;
  settled: number;
  commitment: string;
  passageId: string;
  publicSignals: string;
  owner: string;
};

export type InvoiceReceiptDisplay = {
  asset: string;
  amount: string;
  paymentLinkId: string;
  revealedAccountAddress?: string;
};

export type InvoiceReceiptPayerBinding = {
  stpl1: string;
  message: string;
  signature: string;
};

export type InvoiceReceiptJson = {
  version: typeof INVOICE_RECEIPT_VERSION;
  scope: string;
  invoice: InvoiceReceiptInvoice;
  evidence: InvoiceReceiptEvidence;
  display: InvoiceReceiptDisplay;
  payerBinding?: InvoiceReceiptPayerBinding;
};

export function invoiceReceiptScope(input: {
  applicationId: string;
  poolContract: string;
}): string {
  return `${input.applicationId.trim()}:${input.poolContract.trim()}`;
}

export function serializeInvoiceReceipt(receipt: InvoiceReceiptJson): string {
  return `${JSON.stringify(receipt, undefined, 2)}\n`;
}
