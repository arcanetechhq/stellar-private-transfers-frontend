import type { AddressRevealChoice } from "./address-reveal-choice";
import { applyInvoicePayOutcome } from "./apply-invoice-pay-outcome";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { InvoicePayLock } from "./invoice-pay-lock";
import {
  buildOrdinaryTransferSubmit,
  runPrivateInvoicePayAttempt,
} from "./run-invoice-pay-attempt";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";

export async function runPrivateInvoicePayFromSession(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  invoice: { amount: string; asset: string };
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  reveal: AddressRevealChoice;
  submitOrdinaryTransfer: ReturnType<typeof buildOrdinaryTransferSubmit>;
  setReveal: (reveal: AddressRevealChoice) => void;
  setPaymentsEpoch: (update: (value: number) => number) => void;
  setLock: (
    update: InvoicePayLock | ((current: InvoicePayLock) => InvoicePayLock),
  ) => void;
  setErrorMessage: (message: string | undefined) => void;
}): Promise<void> {
  applyInvoicePayOutcome({
    outcome: await runPrivateInvoicePayAttempt({
      gate: input.gate,
      invoiceId: input.invoiceId,
      invoice: input.invoice,
      payerAccountAddress: input.payerAccountAddress,
      selectedAsset: input.selectedAsset,
      reveal: input.reveal,
      submitOrdinaryTransfer: input.submitOrdinaryTransfer,
    }),
    setReveal: input.setReveal,
    setPaymentsEpoch: input.setPaymentsEpoch,
    setLock: input.setLock,
    setErrorMessage: input.setErrorMessage,
  });
}
