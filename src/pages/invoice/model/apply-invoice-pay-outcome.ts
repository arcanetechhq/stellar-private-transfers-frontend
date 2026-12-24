import type { AddressRevealChoice } from "./address-reveal-choice";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import { unlockMessage } from "./invoice-pay-labels";
import {
  invoicePayLockOnOutcome,
  type InvoicePayLock,
} from "./invoice-pay-lock";

export function applyInvoicePayOutcome(input: {
  outcome: CompleteInvoicePrivatePaymentOutcome;
  setReveal: (reveal: AddressRevealChoice) => void;
  setPaymentsEpoch: (update: (value: number) => number) => void;
  setLock: (
    update: InvoicePayLock | ((current: InvoicePayLock) => InvoicePayLock),
  ) => void;
  setErrorMessage: (message: string | undefined) => void;
}): void {
  if (input.outcome.kind === "link_presented") {
    input.setReveal(input.outcome.nextReveal);
    input.setPaymentsEpoch((value) => value + 1);
    input.setLock(invoicePayLockOnOutcome("locked", { kind: "link_presented" }));
    return;
  }
  input.setLock((current) => invoicePayLockOnOutcome(current, input.outcome));
  if (
    input.outcome.kind === "not_built" ||
    input.outcome.kind === "wallet_rejected" ||
    input.outcome.kind === "network_rejected"
  ) {
    input.setErrorMessage(unlockMessage(input.outcome.kind));
  }
}
