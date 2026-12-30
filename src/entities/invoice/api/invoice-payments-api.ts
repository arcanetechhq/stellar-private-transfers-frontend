import type { InvoiceTerms } from "../model/invoice";
import { postInvoiceRequest, type InvoiceFetch } from "./invoice-request";

type PaymentCall = {
  apiBaseUrl: string;
  invoiceId: string;
  operationId: string;
  fetchInvoice?: InvoiceFetch;
};

function paymentsUrl(input: PaymentCall, action = ""): string {
  const invoiceId = encodeURIComponent(input.invoiceId);
  return `${input.apiBaseUrl}/invoices/${invoiceId}/payments${action}`;
}

export function invoicePaymentConsentMessage(input: {
  invoiceId: string;
  invoice: Pick<InvoiceTerms, "asset" | "amount" | "addressReveal">;
  operationId: string;
  accountAddress: string;
  fee: string;
  time: string;
}): string {
  return [
    "invoice-payment",
    input.invoiceId,
    input.operationId,
    input.accountAddress,
    input.invoice.asset,
    input.invoice.amount,
    input.fee,
    input.invoice.addressReveal ? "reveal" : "hide",
    input.time,
  ].join("\n");
}

export async function reserveInvoicePayment(
  input: PaymentCall & {
    accountAddress: string;
    amount: string;
    amountSalt: string;
    fee: string;
    time: string;
    signature: string;
  },
): Promise<void> {
  const { operationId, accountAddress, amount, amountSalt } = input;
  const { fee, time, signature } = input;
  await postInvoiceRequest({
    url: paymentsUrl(input),
    body: {
      operationId,
      accountAddress,
      amount,
      amountSalt,
      fee,
      time,
      signature,
    },
    fetchInvoice: input.fetchInvoice,
  });
}

export async function bindInvoicePayment(
  input: PaymentCall & { commitment: string },
): Promise<void> {
  await postInvoiceRequest({
    url: paymentsUrl(input, "/commitment"),
    body: {
      operationId: input.operationId,
      commitment: input.commitment.trim().toLowerCase().replace(/^0x/u, ""),
    },
    fetchInvoice: input.fetchInvoice,
  });
}

export async function releaseInvoicePayment(input: PaymentCall): Promise<void> {
  await postInvoiceRequest({
    url: paymentsUrl(input, "/release"),
    body: { operationId: input.operationId },
    fetchInvoice: input.fetchInvoice,
  });
}
