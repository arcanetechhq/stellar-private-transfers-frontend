import {
  freezeAddressRevealChoice,
  nextAttemptAddressRevealChoice,
  revealedAccountAddressForNote,
  type AddressRevealChoice,
} from "./address-reveal-choice";
import {
  createInvoicePaymentLinkAfterEscrowSend,
  presentInvoicePaymentLink,
  type InvoiceEscrowPaymentLinkNote,
} from "./create-invoice-payment-link";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import type { InvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { newInvoicePaymentLinkId } from "./new-invoice-payment-link-id";
import type { PayeeAccountLookup } from "./pay-invoice-from-private-balance";
import {
  payInvoiceFromPublicBalance,
  type PublicDepositSubmit,
} from "./pay-invoice-from-public-balance";

export type ResolvePayeeDepositTarget = (input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}) => Promise<{
  payeePrivateAddress: string;
  escrowNonce?: string;
}>;

type CreateEscrowPaymentLink = (
  note: InvoiceEscrowPaymentLinkNote,
) => Promise<{ linkId: string }>;

type PublicPayCapture = {
  payeeAccountAddress: string;
  escrowNonce: string;
  txId: string;
};

async function capturePublicEscrowDeposit(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  amountDisplay: number;
  fetchPayeeAccount: PayeeAccountLookup;
  resolvePayeeDepositTarget: ResolvePayeeDepositTarget;
  submitPublicDeposit: PublicDepositSubmit;
}): Promise<
  | { kind: "captured"; captured: PublicPayCapture }
  | CompleteInvoicePrivatePaymentOutcome
> {
  let payeeAccountAddress = "";
  let escrowNonce = "";
  let txId = "";
  const paid = await payInvoiceFromPublicBalance({
    gate: input.gate,
    invoiceId: input.invoiceId,
    payerAccountAddress: input.payerAccountAddress,
    assetId: input.assetId,
    assetTokenContract: input.assetTokenContract,
    amountDisplay: input.amountDisplay,
    fetchPayeeAccount: async (arguments_) => {
      payeeAccountAddress = await input.fetchPayeeAccount(arguments_);
      return payeeAccountAddress;
    },
    resolvePayeePrivateAddress: async (arguments_) => {
      const resolved = await input.resolvePayeeDepositTarget(arguments_);
      escrowNonce = resolved.escrowNonce?.trim() ?? "";
      return resolved.payeePrivateAddress;
    },
    submitPublicDeposit: async (arguments_) => {
      const submitted = await input.submitPublicDeposit(arguments_);
      txId = submitted.txId;
      return { txId: submitted.txId };
    },
  });
  if (paid.kind !== "success") {
    return paid;
  }
  if (!payeeAccountAddress || !txId || !escrowNonce) {
    return { kind: "not_built" };
  }
  return {
    kind: "captured",
    captured: { payeeAccountAddress, escrowNonce, txId },
  };
}

export async function completeInvoicePublicPayment(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  amountDisplay: number;
  amount: string;
  asset: string;
  appOrigin: string;
  reveal: AddressRevealChoice;
  fetchPayeeAccount: PayeeAccountLookup;
  resolvePayeeDepositTarget: ResolvePayeeDepositTarget;
  submitPublicDeposit: PublicDepositSubmit;
  createEscrowPaymentLink: CreateEscrowPaymentLink;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
  newLinkId?: () => string;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const paymentLinkId = (input.newLinkId ?? newInvoicePaymentLinkId)();
  const revealedAccountAddress = revealedAccountAddressForNote({
    reveal: input.reveal,
    payerAccountAddress: input.payerAccountAddress,
  });
  const userData = {
    invoiceId: input.invoiceId,
    paymentLinkId,
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
  };
  const capture = await capturePublicEscrowDeposit(input);
  if (capture.kind !== "captured") {
    return capture;
  }
  const presented = await presentInvoicePaymentLink({
    create: () =>
      createInvoicePaymentLinkAfterEscrowSend({
        invoiceId: input.invoiceId,
        payeeAccountAddress: capture.captured.payeeAccountAddress,
        amount: input.amount,
        asset: input.asset,
        appOrigin: input.appOrigin,
        nonce: capture.captured.escrowNonce,
        transactionId: capture.captured.txId,
        userData,
        createEscrowPaymentLink: input.createEscrowPaymentLink,
        invoiceOutgoing: input.invoiceOutgoing,
      }),
  });
  return {
    kind: "link_presented",
    paymentLinkUrl: presented.paymentLinkUrl,
    linkId: presented.linkId,
    reveal: freezeAddressRevealChoice(input.reveal),
    nextReveal: nextAttemptAddressRevealChoice(),
  };
}
