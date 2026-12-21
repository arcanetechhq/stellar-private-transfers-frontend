import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  freezeAddressRevealChoice,
  revealedAccountAddressForNote,
  type AddressRevealChoice,
} from "./address-reveal-choice";
import {
  createInvoicePaymentLinkAfterEscrowSend,
  createInvoicePaymentLinkAfterOrdinaryTransfer,
  presentInvoicePaymentLink,
  type CreateInvoicePaymentLinkResult,
  type InvoiceEscrowPaymentLinkNote,
} from "./create-invoice-payment-link";
import type { InvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import { encodeInvoicePaymentNoteUserData } from "./invoice-payment-note-user-data";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { newInvoicePaymentLinkId } from "./new-invoice-payment-link-id";
import {
  payInvoiceFromPrivateBalance,
  type PayeeAccountLookup,
} from "./pay-invoice-from-private-balance";

export type InvoicePrivatePaymentSubmit = (input: {
  recipientAccountAddress: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
  noteUserData: string;
}) => Promise<{
  txId: string;
  recipientNullifier: string;
  recipientCommitment: string;
  escrowNonce?: string;
}>;

export type CompleteInvoicePrivatePaymentOutcome =
  | { kind: "blocked" }
  | { kind: "not_built" }
  | { kind: "wallet_rejected" }
  | { kind: "network_rejected" }
  | {
      kind: "link_presented";
      paymentLinkUrl: string;
      linkId: string;
      reveal: AddressRevealChoice;
      nextReveal: AddressRevealChoice;
    };

type CreatePaymentLink = (
  note: SealedPrivateNote & {
    accountAddress: string;
    linkId: string;
    invoiceId: string;
    revealedAccountAddress?: string;
    asset: string;
    amount: string;
  },
) => Promise<{ linkId: string }>;

type CreateEscrowPaymentLink = (
  note: InvoiceEscrowPaymentLinkNote,
) => Promise<{ linkId: string }>;

type CapturedTransfer = {
  payeeAccountAddress: string;
  recipientNullifier: string;
  recipientCommitment: string;
  txId: string;
  escrowNonce?: string;
};

type InvoicePaymentUserData = {
  invoiceId: string;
  paymentLinkId: string;
  revealedAccountAddress?: string;
};

function presentedOutcome(
  presented: CreateInvoicePaymentLinkResult,
  reveal: AddressRevealChoice,
): CompleteInvoicePrivatePaymentOutcome {
  return {
    kind: "link_presented",
    paymentLinkUrl: presented.paymentLinkUrl,
    linkId: presented.linkId,
    reveal: freezeAddressRevealChoice(reveal),
    nextReveal: freezeAddressRevealChoice(reveal),
  };
}

async function presentPrivateOrEscrowLink(input: {
  invoiceId: string;
  amount: string;
  asset: string;
  appOrigin: string;
  reveal: AddressRevealChoice;
  userData: InvoicePaymentUserData;
  captured: CapturedTransfer;
  readSealedPrivateNote: (input: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink: CreatePaymentLink;
  createEscrowPaymentLink?: CreateEscrowPaymentLink;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const escrowNonce = input.captured.escrowNonce?.trim() ?? "";
  const createEscrowPaymentLink = input.createEscrowPaymentLink;
  if (escrowNonce) {
    if (!createEscrowPaymentLink) {
      return { kind: "not_built" };
    }
    const presented = await presentInvoicePaymentLink({
      create: () =>
        createInvoicePaymentLinkAfterEscrowSend({
          invoiceId: input.invoiceId,
          payeeAccountAddress: input.captured.payeeAccountAddress,
          amount: input.amount,
          asset: input.asset,
          appOrigin: input.appOrigin,
          nonce: escrowNonce,
          transactionId: input.captured.txId,
          userData: input.userData,
          createEscrowPaymentLink,
          outgoingRecords: input.outgoingRecords,
          invoiceOutgoing: input.invoiceOutgoing,
        }),
    });
    return presentedOutcome(presented, input.reveal);
  }
  const presented = await presentInvoicePaymentLink({
    create: async () => {
      const sealed = await input.readSealedPrivateNote({
        txId: input.captured.txId,
        recipientCommitment: input.captured.recipientCommitment,
      });
      return createInvoicePaymentLinkAfterOrdinaryTransfer({
        invoiceId: input.invoiceId,
        payeeAccountAddress: input.captured.payeeAccountAddress,
        amount: input.amount,
        asset: input.asset,
        appOrigin: input.appOrigin,
        nullifier: input.captured.recipientNullifier,
        userData: input.userData,
        sealedNote: sealed,
        createPaymentLink: input.createPaymentLink,
        outgoingRecords: input.outgoingRecords,
        invoiceOutgoing: input.invoiceOutgoing,
      });
    },
  });
  return presentedOutcome(presented, input.reveal);
}

function invoicePaymentLinkId(input: {
  chosenLinkId: string | undefined;
  recipientCommitment: string;
}): string {
  const commitmentLinkId = input.recipientCommitment.trim().toLowerCase().replace(/^0x/u, "");
  return input.chosenLinkId ?? (commitmentLinkId || newInvoicePaymentLinkId());
}

function captureSubmittedTransfer(input: {
  submitted: Awaited<ReturnType<InvoicePrivatePaymentSubmit>>;
  recipientAccountAddress: string;
}): CapturedTransfer {
  return {
    payeeAccountAddress: input.recipientAccountAddress,
    recipientNullifier: input.submitted.recipientNullifier,
    recipientCommitment: input.submitted.recipientCommitment,
    txId: input.submitted.txId,
    ...(input.submitted.escrowNonce ? { escrowNonce: input.submitted.escrowNonce } : {}),
  };
}

export async function completeInvoicePrivatePayment(input: {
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
  submitOrdinaryTransfer: InvoicePrivatePaymentSubmit;
  readSealedPrivateNote: (input: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink: CreatePaymentLink;
  createEscrowPaymentLink?: CreateEscrowPaymentLink;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
  newLinkId?: () => string;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const chosenLinkId = input.newLinkId?.();
  const revealedAccountAddress = revealedAccountAddressForNote({ reveal: input.reveal, payerAccountAddress: input.payerAccountAddress });
  let captured: CapturedTransfer | undefined;
  const paid = await payInvoiceFromPrivateBalance({
    gate: input.gate,
    invoiceId: input.invoiceId,
    payerAccountAddress: input.payerAccountAddress,
    assetId: input.assetId,
    assetTokenContract: input.assetTokenContract,
    amountDisplay: input.amountDisplay,
    fetchPayeeAccount: input.fetchPayeeAccount,
    submitOrdinaryTransfer: async (arguments_) => {
      const provisionalLinkId = chosenLinkId ?? newInvoicePaymentLinkId();
      const submitted = await input.submitOrdinaryTransfer({
        ...arguments_,
        noteUserData: encodeInvoicePaymentNoteUserData({
          invoiceId: input.invoiceId,
          paymentLinkId: provisionalLinkId,
          ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
        }),
      });
      captured = captureSubmittedTransfer({
        submitted,
        recipientAccountAddress: arguments_.recipientAccountAddress,
      });
      return { txId: submitted.txId };
    },
  });
  if (paid.kind !== "success" || !captured) {
    return paid.kind === "success" ? { kind: "not_built" } : paid;
  }
  const paymentLinkId = invoicePaymentLinkId({
    chosenLinkId,
    recipientCommitment: captured.recipientCommitment,
  });
  const userData = {
    invoiceId: input.invoiceId,
    paymentLinkId,
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
  };
  return presentPrivateOrEscrowLink({
    invoiceId: input.invoiceId,
    amount: input.amount,
    asset: input.asset,
    appOrigin: input.appOrigin,
    reveal: input.reveal,
    userData,
    captured,
    readSealedPrivateNote: input.readSealedPrivateNote,
    createPaymentLink: input.createPaymentLink,
    createEscrowPaymentLink: input.createEscrowPaymentLink,
    outgoingRecords: input.outgoingRecords,
    invoiceOutgoing: input.invoiceOutgoing,
  });
}
