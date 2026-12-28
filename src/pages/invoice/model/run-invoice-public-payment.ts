import { paymentAppOrigin } from "@/shared/lib/payment-link/payment-app-origin";
import {
  postEscrowPaymentLink,
  postPrivatePaymentLink,
} from "@/shared/lib/payment-link/payment-link-api";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import type { AppDispatch } from "@/store";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { AddressRevealChoice } from "./address-reveal-choice";
import {
  completeInvoicePublicPayment,
  type ResolvePayeeDepositTarget,
} from "./complete-invoice-public-payment";
import { completeInvoiceRegisteredPublicPayment } from "./complete-invoice-registered-public-payment";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { thisClientInvoiceOutgoingPayments } from "./invoice-outgoing-payments";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";
import {
  resolvePayeeDepositTargetForInvoice,
  resolvePayeePrivateAddressForInvoice,
  submitInvoicePublicDeposit,
} from "./run-invoice-public-deposit";

async function createEscrowInvoicePaymentLink(note: {
  accountAddress: string;
  nonce: string;
  transactionId: string;
  linkId?: string;
  invoiceId?: string;
  asset?: string;
  amount?: string;
  revealedAccountAddress?: string;
}): Promise<{ linkId: string }> {
  return postEscrowPaymentLink({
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
  });
}

export async function runInvoicePublicPayment(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  invoice: { amount: string; asset: string };
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  reveal: AddressRevealChoice;
  dispatch: AppDispatch;
  resolvePayeeDepositTarget?: ResolvePayeeDepositTarget;
}): Promise<CompleteInvoicePrivatePaymentOutcome | PayInvoiceOutcome> {
  const resolveTarget =
    input.resolvePayeeDepositTarget ?? resolvePayeeDepositTargetForInvoice;
  let payeeAccountAddress = "";
  try {
    payeeAccountAddress = await fetchPayeeAccountForInvoice({
      invoiceId: input.invoiceId,
      payerAccountAddress: input.payerAccountAddress,
      now: () => new Date(),
    });
  } catch {
    return { kind: "not_built" };
  }
  let target: Awaited<ReturnType<ResolvePayeeDepositTarget>>;
  try {
    target = await resolveTarget({
      payeeAccountAddress,
      payerAccountAddress: input.payerAccountAddress,
    });
  } catch {
    return { kind: "not_built" };
  }
  if (target.escrowNonce) {
    return completeInvoicePublicPayment({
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
      fetchPayeeAccount: async () => payeeAccountAddress,
      resolvePayeeDepositTarget: async () => target,
      submitPublicDeposit: (arguments_) =>
        submitInvoicePublicDeposit({
          dispatch: input.dispatch,
          payeePrivateAddress: arguments_.payeePrivateAddress,
          payerAccountAddress: arguments_.payerAccountAddress,
          assetId: arguments_.assetId,
          amountDisplay: arguments_.amountDisplay,
        }),
      createEscrowPaymentLink: createEscrowInvoicePaymentLink,
      invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
    });
  }
  return completeInvoiceRegisteredPublicPayment({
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
    fetchPayeeAccount: async () => payeeAccountAddress,
    resolvePayeePrivateAddress: resolvePayeePrivateAddressForInvoice,
    submitPublicDeposit: (arguments_) =>
      submitInvoicePublicDeposit({
        dispatch: input.dispatch,
        payeePrivateAddress: arguments_.payeePrivateAddress,
        payerAccountAddress: arguments_.payerAccountAddress,
        assetId: arguments_.assetId,
        amountDisplay: arguments_.amountDisplay,
      }),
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
    outgoingRecords: thisClientOutgoingRecords(),
    invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
  });
}
