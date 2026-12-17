import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { RecipientRegistryStatus } from "./recipient-registry-status";
import {
  submitTransferBesidePaymentLink,
  type EscrowPaymentLinkNote,
  type SealedPrivateNote,
} from "./payment-link-transfer";

type SubmittedTransfer = {
  txId: string;
  coinDeliveryWarning?: string;
  recipientCommitment?: string;
  escrowNonce?: string;
  recipientNullifier?: string;
};

export async function submitConfidentialTransferBesideLink(input: {
  linkGeneration: boolean;
  registryStatus: RecipientRegistryStatus;
  appOrigin: string;
  recipientTrim: string;
  amount?: string;
  asset?: string;
  outgoingRecords?: OutgoingRecordStore;
  submitTransfer: () => Promise<SubmittedTransfer>;
  readSealedPrivateNote?: (captured: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink?: (
    note: SealedPrivateNote & { accountAddress: string },
  ) => Promise<{ linkId: string }>;
  createEscrowPaymentLink?: (
    note: EscrowPaymentLinkNote,
  ) => Promise<{ linkId: string }>;
}): Promise<SubmittedTransfer & { paymentLink?: string }> {
  let txId = "";
  let recipientCommitment = "";
  let escrowNonce = "";
  let coinDeliveryWarning: string | undefined;
  const beside = await submitTransferBesidePaymentLink({
    linkGeneration: input.linkGeneration,
    registryStatus: input.registryStatus,
    accountAddress: input.recipientTrim,
    appOrigin: input.appOrigin,
    amount: input.amount,
    asset: input.asset,
    outgoingRecords: input.outgoingRecords,
    submitTransfer: async () => {
      const submitted = await input.submitTransfer();
      txId = submitted.txId;
      recipientCommitment = submitted.recipientCommitment ?? "";
      escrowNonce = submitted.escrowNonce ?? "";
      coinDeliveryWarning = submitted.coinDeliveryWarning;
      return {
        txId: submitted.txId,
        ...(escrowNonce ? { escrowNonce } : {}),
        nullifier: submitted.recipientNullifier,
      };
    },
    readSealedPrivateNote: () =>
      readCapturedSealedNote({
        readSealedPrivateNote: input.readSealedPrivateNote,
        txId,
        recipientCommitment,
      }),
    createPaymentLink: (note) =>
      createCapturedPaymentLink({
        createPaymentLink: input.createPaymentLink,
        note,
      }),
    createEscrowPaymentLink: input.createEscrowPaymentLink,
  });
  return {
    txId: beside.txId,
    coinDeliveryWarning,
    paymentLink: beside.paymentLink,
  };
}

async function readCapturedSealedNote(input: {
  readSealedPrivateNote?: (captured: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  txId: string;
  recipientCommitment: string;
}): Promise<SealedPrivateNote> {
  if (!input.readSealedPrivateNote) {
    throw new Error("The payment link was not created.");
  }
  return input.readSealedPrivateNote({
    txId: input.txId,
    recipientCommitment: input.recipientCommitment,
  });
}

async function createCapturedPaymentLink(input: {
  createPaymentLink?: (
    note: SealedPrivateNote & { accountAddress: string },
  ) => Promise<{ linkId: string }>;
  note: SealedPrivateNote & { accountAddress: string };
}): Promise<{ linkId: string }> {
  if (!input.createPaymentLink) {
    throw new Error("The payment link was not created.");
  }
  return input.createPaymentLink(input.note);
}
