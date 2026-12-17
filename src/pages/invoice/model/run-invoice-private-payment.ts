import { paymentAppOrigin } from "@/pages/create-transfer/model/payment-link-transfer";
import {
  postEscrowPaymentLink,
  postPrivatePaymentLink,
} from "@/shared/lib/payment-link/payment-link-api";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { AddressRevealChoice } from "./address-reveal-choice";
import {
  completeInvoicePrivatePayment,
  type CompleteInvoicePrivatePaymentOutcome,
  type InvoicePrivatePaymentSubmit,
} from "./complete-invoice-private-payment";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { thisClientInvoiceOutgoingPayments } from "./invoice-outgoing-payments";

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
  return completeInvoicePrivatePayment({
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
    submitOrdinaryTransfer: input.submitOrdinaryTransfer,
    readSealedPrivateNote: readSealedPrivateNoteAfterSubmit,
    createPaymentLink: async (note) =>
      postPrivatePaymentLink({
        apiBaseUrl: getRequiredApiBaseUrl(),
        accountAddress: note.accountAddress,
        encryptedData: note.encryptedData,
        ephemeralX: note.ephemeralX,
        ephemeralY: note.ephemeralY,
        commitment: note.commitment,
        linkId: note.linkId,
        invoiceId: note.invoiceId,
        asset: note.asset,
        amount: note.amount,
        ...(note.revealedAccountAddress
          ? { revealedAccountAddress: note.revealedAccountAddress }
          : {}),
      }),
    createEscrowPaymentLink: async (note) =>
      postEscrowPaymentLink({
        apiBaseUrl: getRequiredApiBaseUrl(),
        accountAddress: note.accountAddress,
        nonce: note.nonce,
        transactionId: note.transactionId,
        ...(note.linkId ? { linkId: note.linkId } : {}),
        ...(note.invoiceId ? { invoiceId: note.invoiceId } : {}),
        ...(note.asset ? { asset: note.asset } : {}),
        ...(note.amount ? { amount: note.amount } : {}),
        ...(note.revealedAccountAddress
          ? { revealedAccountAddress: note.revealedAccountAddress }
          : {}),
      }),
    outgoingRecords: thisClientOutgoingRecords(),
    invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
  });
}
