import { postInvoiceRequest, type InvoiceFetch } from "./invoice-request";

export function invoiceCancelProofMessage(input: {
  invoiceId: string;
  accountAddress: string;
  time: string;
}): string {
  return [
    "invoice-cancel",
    input.invoiceId,
    input.accountAddress,
    input.time,
  ].join("\n");
}

export async function postInvoiceCancel(input: {
  apiBaseUrl: string;
  invoiceId: string;
  accountAddress: string;
  time: string;
  signature: string;
  fetchInvoice?: InvoiceFetch;
}): Promise<void> {
  const { accountAddress, time, signature } = input;
  await postInvoiceRequest({
    url: `${input.apiBaseUrl}/invoices/${encodeURIComponent(input.invoiceId)}/cancel`,
    body: { accountAddress, time, signature },
    fetchInvoice: input.fetchInvoice,
  });
}
