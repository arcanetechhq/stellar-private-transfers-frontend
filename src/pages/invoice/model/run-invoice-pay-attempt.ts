import type { AppDispatch } from "@/store";
import { buildInvoicePaySubmit } from "./build-invoice-pay-submit";
import type { AddressRevealChoice } from "./address-reveal-choice";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";
import { runInvoicePublicPayment } from "./run-invoice-public-payment";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";

export function buildOrdinaryTransferSubmit(input: {
  dispatch: AppDispatch;
  invoiceId: string;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}) {
  return buildInvoicePaySubmit(input);
}

export async function runPublicInvoicePayAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  amount: string;
  asset: string;
  reveal: AddressRevealChoice;
  dispatch: AppDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): Promise<CompleteInvoicePrivatePaymentOutcome | PayInvoiceOutcome> {
  return runInvoicePublicPayment({
    gate: context.gate,
    invoiceId: context.invoiceId,
    invoice: { amount: context.amount, asset: context.asset },
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    reveal: context.reveal,
    dispatch: context.dispatch,
    ensureWalletPrivateAddress: context.ensureWalletPrivateAddress,
    ensureWalletScalar: context.ensureWalletScalar,
  });
}
