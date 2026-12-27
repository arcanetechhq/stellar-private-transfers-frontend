import { paymentAppOrigin } from "@/shared/lib/payment-link/payment-app-origin";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { AddressRevealChoice } from "./address-reveal-choice";
import {
  completeInvoicePrivatePayment,
  type CompleteInvoicePrivatePaymentOutcome,
  type InvoicePrivatePaymentSubmit,
} from "./complete-invoice-private-payment";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { thisClientInvoiceOutgoingPayments } from "./invoice-outgoing-payments";
import {
  postInvoiceEscrowPaymentLink,
  postInvoicePrivatePaymentLink,
} from "./post-invoice-payment-link";
import { rememberReceiptAfterInvoicePay } from "./remember-receipt-after-invoice-pay";

export async function runInvoicePrivatePayment(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  invoice: { amount: string; asset: string };
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  reveal: AddressRevealChoice;
  submitOrdinaryTransfer: InvoicePrivatePaymentSubmit;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  let txId = "";
  let commitment = "";
  const outcome = await completeInvoicePrivatePayment({
    gate: input.gate,
    invoiceId: input.invoiceId,
    payerAccountAddress: input.payerAccountAddress,
    assetId: input.assetId,
    assetTokenContract: input.assetTokenContract,
    amountDisplay: Number.parseFloat(input.invoice.amount),
    amount: input.invoice.amount,
    asset: input.invoice.asset,
    appOrigin: paymentAppOrigin(),
    reveal: input.reveal,
    fetchPayeeAccount: ({ invoiceId, payerAccountAddress }) =>
      fetchPayeeAccountForInvoice({
        invoiceId,
        payerAccountAddress,
        now: () => new Date(),
      }),
    submitOrdinaryTransfer: async (arguments_) => {
      const submitted = await input.submitOrdinaryTransfer(arguments_);
      txId = submitted.txId;
      commitment = submitted.recipientCommitment;
      return submitted;
    },
    readSealedPrivateNote: readSealedPrivateNoteAfterSubmit,
    createPaymentLink: postInvoicePrivatePaymentLink,
    createEscrowPaymentLink: postInvoiceEscrowPaymentLink,
    outgoingRecords: thisClientOutgoingRecords(),
    invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
  });
  await rememberReceiptAfterInvoicePay({
    outcome,
    invoiceId: input.invoiceId,
    amount: input.invoice.amount,
    asset: input.invoice.asset,
    txId,
    commitment,
    reveal: input.reveal,
    payerAccountAddress: input.payerAccountAddress,
  });
  return outcome;
}
