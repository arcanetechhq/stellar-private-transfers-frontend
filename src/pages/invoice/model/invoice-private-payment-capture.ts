import { encodeInvoicePaymentNoteUserData } from "./invoice-payment-note-user-data";
import { newInvoicePaymentLinkId } from "./new-invoice-payment-link-id";
import type { InvoicePrivatePaymentSubmit } from "./complete-invoice-private-payment";
import type { OrdinaryTransferSubmit } from "./pay-invoice-from-private-balance";

export type CapturedPrivateTransfer = {
  payeeAccountAddress: string;
  recipientNullifier: string;
  recipientCommitment: string;
  txId: string;
  escrowNonce?: string;
};

export function invoicePaymentLinkId(input: {
  chosenLinkId: string | undefined;
  recipientCommitment: string;
}): string {
  const commitmentLinkId = input.recipientCommitment
    .trim()
    .toLowerCase()
    .replace(/^0x/u, "");
  return input.chosenLinkId ?? (commitmentLinkId || newInvoicePaymentLinkId());
}

function captureSubmittedTransfer(input: {
  submitted: Awaited<ReturnType<InvoicePrivatePaymentSubmit>>;
  recipientAccountAddress: string;
}): CapturedPrivateTransfer {
  return {
    payeeAccountAddress: input.recipientAccountAddress,
    recipientNullifier: input.submitted.recipientNullifier,
    recipientCommitment: input.submitted.recipientCommitment,
    txId: input.submitted.txId,
    ...(input.submitted.escrowNonce
      ? { escrowNonce: input.submitted.escrowNonce }
      : {}),
  };
}

export function submitPrivateInvoiceTransfer(input: {
  invoiceId: string;
  chosenLinkId: string | undefined;
  revealedAccountAddress: string | undefined;
  submitOrdinaryTransfer: InvoicePrivatePaymentSubmit;
  onCaptured: (captured: CapturedPrivateTransfer) => void;
}): OrdinaryTransferSubmit {
  return async (arguments_) => {
    const provisionalLinkId = input.chosenLinkId ?? newInvoicePaymentLinkId();
    const submitted = await input.submitOrdinaryTransfer({
      ...arguments_,
      noteUserData: encodeInvoicePaymentNoteUserData({
        invoiceId: input.invoiceId,
        paymentLinkId: provisionalLinkId,
        ...(input.revealedAccountAddress
          ? { revealedAccountAddress: input.revealedAccountAddress }
          : {}),
      }),
    });
    input.onCaptured(
      captureSubmittedTransfer({
        submitted,
        recipientAccountAddress: arguments_.recipientAccountAddress,
      }),
    );
    return { txId: submitted.txId };
  };
}
