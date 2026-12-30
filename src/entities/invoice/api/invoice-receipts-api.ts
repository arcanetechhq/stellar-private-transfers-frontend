import {
  type InvoiceReceipt,
  readInvoiceReceipt,
} from "../model/invoice-receipt";
import {
  InvoiceRequestError,
  postInvoiceRequest,
  type InvoiceFetch,
} from "./invoice-request";

const HTTP_NOT_FOUND = 404;

export type AccountProof = {
  accountAddress: string;
  time: string;
  signature: string;
};

export type ReceiptProof = { operationId: string } | AccountProof;

type ReceiptCall = { apiBaseUrl: string; fetchInvoice?: InvoiceFetch };

export function invoiceReceiptProofMessage(input: {
  invoiceId: string;
  accountAddress: string;
  time: string;
}): string {
  return [
    "invoice-receipt",
    input.invoiceId,
    input.accountAddress,
    input.time,
  ].join("\n");
}

export function receiptByNoteProofMessage(input: {
  commitment: string;
  accountAddress: string;
  time: string;
}): string {
  return [
    "invoice-receipt-by-note",
    input.commitment,
    input.accountAddress,
    input.time,
  ].join("\n");
}

async function requestReceipt(input: {
  url: string;
  body: unknown;
  fetchInvoice?: InvoiceFetch;
}): Promise<InvoiceReceipt | undefined> {
  let body: unknown;
  try {
    body = await postInvoiceRequest(input);
  } catch (error) {
    if (
      error instanceof InvoiceRequestError &&
      error.status === HTTP_NOT_FOUND
    ) {
      return undefined;
    }
    throw error;
  }
  const receipt = readInvoiceReceipt(body);
  if (!receipt) {
    throw new Error("The server returned no readable receipt.");
  }
  return receipt;
}

export async function fetchInvoiceReceipt(
  input: ReceiptCall & { invoiceId: string; proof: ReceiptProof },
): Promise<InvoiceReceipt | undefined> {
  return requestReceipt({
    url: `${input.apiBaseUrl}/invoice-receipts/${encodeURIComponent(input.invoiceId)}`,
    body: input.proof,
    fetchInvoice: input.fetchInvoice,
  });
}

export async function findInvoiceReceiptByNote(
  input: ReceiptCall & { commitment: string; proof: AccountProof },
): Promise<InvoiceReceipt | undefined> {
  return requestReceipt({
    url: `${input.apiBaseUrl}/invoice-receipts/by-note`,
    body: { commitment: input.commitment, ...input.proof },
    fetchInvoice: input.fetchInvoice,
  });
}

export async function verifyInvoiceReceipt(
  input: ReceiptCall & { receipt: InvoiceReceipt },
): Promise<boolean> {
  const verdict = await postInvoiceRequest({
    url: `${input.apiBaseUrl}/invoice-receipts/verify`,
    body: input.receipt,
    fetchInvoice: input.fetchInvoice,
  });
  return (
    typeof verdict === "object" &&
    verdict !== null &&
    "valid" in verdict &&
    verdict.valid === true
  );
}
