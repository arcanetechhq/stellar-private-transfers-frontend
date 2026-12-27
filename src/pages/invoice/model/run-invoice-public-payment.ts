import { paymentAppOrigin } from "@/shared/lib/payment-link/payment-app-origin";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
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
  postInvoiceEscrowPaymentLink,
  postInvoicePrivatePaymentLink,
} from "./post-invoice-payment-link";
import { rememberReceiptAfterInvoicePay } from "./remember-receipt-after-invoice-pay";
import {
  resolvePayeeDepositTargetForInvoice,
  resolvePayeePrivateAddressForInvoice,
  submitInvoicePublicDeposit,
} from "./run-invoice-public-deposit";

type PublicPayInput = {
  gate: InvoicePayGate;
  invoiceId: string;
  invoice: { amount: string; asset: string };
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  reveal: AddressRevealChoice;
  dispatch: AppDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
};

async function finishPublicPay(input: {
  pay: PublicPayInput;
  outcome: CompleteInvoicePrivatePaymentOutcome | PayInvoiceOutcome;
  txId: string;
  commitment: string;
}): Promise<CompleteInvoicePrivatePaymentOutcome | PayInvoiceOutcome> {
  if (input.outcome.kind === "link_presented") {
    await rememberReceiptAfterInvoicePay({
      outcome: input.outcome,
      invoiceId: input.pay.invoiceId,
      amount: input.pay.invoice.amount,
      asset: input.pay.invoice.asset,
      txId: input.txId,
      commitment: input.commitment,
      reveal: input.pay.reveal,
      payerAccountAddress: input.pay.payerAccountAddress,
    });
  }
  return input.outcome;
}

async function resolveInvoicePayeeTarget(input: {
  invoiceId: string;
  payerAccountAddress: string;
  resolvePayeeDepositTarget?: ResolvePayeeDepositTarget;
}): Promise<
  | { kind: "not_built" }
  | {
      kind: "ready";
      payeeAccountAddress: string;
      target: Awaited<ReturnType<ResolvePayeeDepositTarget>>;
    }
> {
  const resolveTarget =
    input.resolvePayeeDepositTarget ?? resolvePayeeDepositTargetForInvoice;
  try {
    const payeeAccountAddress = await fetchPayeeAccountForInvoice({
      invoiceId: input.invoiceId,
      payerAccountAddress: input.payerAccountAddress,
      now: () => new Date(),
    });
    const target = await resolveTarget({
      payeeAccountAddress,
      payerAccountAddress: input.payerAccountAddress,
    });
    return { kind: "ready", payeeAccountAddress, target };
  } catch {
    return { kind: "not_built" };
  }
}

export async function runInvoicePublicPayment(
  input: PublicPayInput & {
    resolvePayeeDepositTarget?: ResolvePayeeDepositTarget;
  },
): Promise<CompleteInvoicePrivatePaymentOutcome | PayInvoiceOutcome> {
  const resolved = await resolveInvoicePayeeTarget(input);
  if (resolved.kind !== "ready") {
    return resolved;
  }
  const capture = { txId: "", commitment: "" };
  const submitPublicDeposit = invoicePublicDepositSubmit({
    pay: input,
    capture,
  });
  const outcome = resolved.target.escrowNonce
    ? await completeInvoicePublicPayment({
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
        fetchPayeeAccount: async () => resolved.payeeAccountAddress,
        resolvePayeeDepositTarget: async () => resolved.target,
        submitPublicDeposit,
        createEscrowPaymentLink: postInvoiceEscrowPaymentLink,
        invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
      })
    : await completeInvoiceRegisteredPublicPayment({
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
        fetchPayeeAccount: async () => resolved.payeeAccountAddress,
        resolvePayeePrivateAddress: resolvePayeePrivateAddressForInvoice,
        submitPublicDeposit,
        readSealedPrivateNote: readSealedPrivateNoteAfterSubmit,
        createPaymentLink: postInvoicePrivatePaymentLink,
        outgoingRecords: thisClientOutgoingRecords(),
        invoiceOutgoing: thisClientInvoiceOutgoingPayments(),
      });
  return finishPublicPay({
    pay: input,
    outcome,
    txId: capture.txId,
    commitment: capture.commitment,
  });
}

function invoicePublicDepositSubmit(input: {
  pay: PublicPayInput;
  capture: { txId: string; commitment: string };
}) {
  return async (arguments_: {
    payeePrivateAddress: string;
    payerAccountAddress: string;
    assetId: string;
    tokenContractRaw: string;
    amountDisplay: number;
  }) => {
    const submitted = await submitInvoicePublicDeposit({
      dispatch: input.pay.dispatch,
      invoiceId: input.pay.invoiceId,
      payeePrivateAddress: arguments_.payeePrivateAddress,
      payerAccountAddress: arguments_.payerAccountAddress,
      assetId: arguments_.assetId,
      amountDisplay: arguments_.amountDisplay,
      ensureWalletPrivateAddress: input.pay.ensureWalletPrivateAddress,
      ensureWalletScalar: input.pay.ensureWalletScalar,
    });
    input.capture.txId = submitted.txId;
    input.capture.commitment = submitted.recipientCommitment;
    return submitted;
  };
}
