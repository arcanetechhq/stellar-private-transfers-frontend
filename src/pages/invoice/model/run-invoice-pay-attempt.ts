import type { AppDispatch } from "@/store";
import { buildInvoicePaySubmit } from "./build-invoice-pay-submit";
import type { AddressRevealChoice } from "./address-reveal-choice";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";
import { payInvoiceFromPublicBalance } from "./pay-invoice-from-public-balance";
import { runInvoicePrivatePayment } from "./run-invoice-private-payment";
import {
  resolvePayeePrivateAddressForInvoice,
  submitInvoicePublicDeposit,
} from "./run-invoice-public-deposit";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";

export function buildOrdinaryTransferSubmit(input: {
  dispatch: AppDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}) {
  return buildInvoicePaySubmit(input);
}

export async function runPrivateInvoicePayAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  invoice: { amount: string; asset: string };
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  reveal: AddressRevealChoice;
  submitOrdinaryTransfer: ReturnType<typeof buildInvoicePaySubmit>;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  return runInvoicePrivatePayment({
    gate: context.gate,
    invoiceId: context.invoiceId,
    invoice: context.invoice,
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    reveal: context.reveal,
    submitOrdinaryTransfer: context.submitOrdinaryTransfer,
  });
}

export async function runPublicInvoicePayAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  amount: string;
  dispatch: AppDispatch;
}): Promise<PayInvoiceOutcome> {
  return payInvoiceFromPublicBalance({
    gate: context.gate,
    invoiceId: context.invoiceId,
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    amountDisplay: Number.parseFloat(context.amount),
    fetchPayeeAccount: ({ invoiceId, payerAccountAddress }) =>
      fetchPayeeAccountForInvoice({
        invoiceId,
        payerAccountAddress,
        now: () => new Date(),
      }),
    resolvePayeePrivateAddress: resolvePayeePrivateAddressForInvoice,
    submitPublicDeposit: (arguments_) =>
      submitInvoicePublicDeposit({
        dispatch: context.dispatch,
        payeePrivateAddress: arguments_.payeePrivateAddress,
        payerAccountAddress: arguments_.payerAccountAddress,
        assetId: arguments_.assetId,
        amountDisplay: arguments_.amountDisplay,
      }),
  });
}
