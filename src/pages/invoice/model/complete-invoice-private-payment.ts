import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  freezeAddressRevealChoice,
  nextAttemptAddressRevealChoice,
  revealedAccountAddressForNote,
  type AddressRevealChoice,
} from "./address-reveal-choice";
import {
  createInvoicePaymentLinkAfterOrdinaryTransfer,
  presentInvoicePaymentLink,
  type CreateInvoicePaymentLinkResult,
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

type CapturedTransfer = {
  payeeAccountAddress: string;
  recipientNullifier: string;
  recipientCommitment: string;
  txId: string;
};

async function presentLinkForCapturedTransfer(input: {
  invoiceId: string;
  amount: string;
  asset: string;
  appOrigin: string;
  reveal: AddressRevealChoice;
  userData: {
    invoiceId: string;
    paymentLinkId: string;
    revealedAccountAddress?: string;
  };
  captured: CapturedTransfer;
  readSealedPrivateNote: (input: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink: CreatePaymentLink;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const createOnce = async (): Promise<CreateInvoicePaymentLinkResult> => {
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
  };
  const presented = await presentInvoicePaymentLink({ create: createOnce });
  return {
    kind: "link_presented",
    paymentLinkUrl: presented.paymentLinkUrl,
    linkId: presented.linkId,
    reveal: freezeAddressRevealChoice(input.reveal),
    nextReveal: nextAttemptAddressRevealChoice(),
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
  outgoingRecords: OutgoingRecordStore;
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
  const noteUserData = encodeInvoicePaymentNoteUserData(userData);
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
      const submitted = await input.submitOrdinaryTransfer({
        ...arguments_,
        noteUserData,
      });
      captured = {
        payeeAccountAddress: arguments_.recipientAccountAddress,
        recipientNullifier: submitted.recipientNullifier,
        recipientCommitment: submitted.recipientCommitment,
        txId: submitted.txId,
      };
      return { txId: submitted.txId };
    },
  });
  if (paid.kind !== "success") {
    return paid;
  }
  if (!captured) {
    return { kind: "not_built" };
  }
  return presentLinkForCapturedTransfer({
    invoiceId: input.invoiceId,
    amount: input.amount,
    asset: input.asset,
    appOrigin: input.appOrigin,
    reveal: input.reveal,
    userData,
    captured,
    readSealedPrivateNote: input.readSealedPrivateNote,
    createPaymentLink: input.createPaymentLink,
    outgoingRecords: input.outgoingRecords,
    invoiceOutgoing: input.invoiceOutgoing,
  });
}
