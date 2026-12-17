import { PRIVATE_NOTE_KIND } from "@/shared/lib/payment-link/payment-link-api";
import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import type { RecipientRegistryStatus } from "./recipient-registry-status";



export type PaymentLinkTransferResult = {
  txId: string;
  paymentLink?: string;
};

export type EscrowPaymentLinkNote = {
  accountAddress: string;
  nonce: string;
  transactionId: string;
};

type SubmitBesidePaymentLinkInput = {
  linkGeneration: boolean;
  registryStatus: RecipientRegistryStatus;
  accountAddress: string;
  appOrigin: string;
  amount?: string;
  asset?: string;
  outgoingRecords?: OutgoingRecordStore;
  submitTransfer: () => Promise<{
    txId: string;
    escrowNonce?: string;
    nullifier?: string;
  }>;
  readSealedPrivateNote: () => Promise<SealedPrivateNote>;
  createPaymentLink: (
    note: SealedPrivateNote & { accountAddress: string },
  ) => Promise<{ linkId: string }>;
  createEscrowPaymentLink?: (
    note: EscrowPaymentLinkNote,
  ) => Promise<{ linkId: string }>;
};

async function createEscrowLinkAfterSubmit(
  input: SubmitBesidePaymentLinkInput,
  submitted: { txId: string; escrowNonce?: string },
): Promise<PaymentLinkTransferResult> {
  const nonce = submitted.escrowNonce?.trim() ?? "";
  if (!nonce || !input.createEscrowPaymentLink) {
    throw new Error("The payment link was not created.");
  }
  const created = await input.createEscrowPaymentLink({
    accountAddress: input.accountAddress,
    nonce,
    transactionId: submitted.txId,
  });
  return {
    txId: submitted.txId,
    paymentLink: paymentLinkToPassOn({
      origin: input.appOrigin,
      linkId: created.linkId,
    }),
  };
}

function rememberCreatedOutgoingRecord(input: {
  store: OutgoingRecordStore | undefined;
  linkId: string;
  accountAddress: string;
  amount: string | undefined;
  asset: string | undefined;
  nullifier: string | undefined;
}): void {
  if (!input.store || !input.amount || !input.asset || !input.nullifier) {
    return;
  }
  input.store.remember({
    linkId: input.linkId,
    accountAddress: input.accountAddress,
    amount: input.amount,
    asset: input.asset,
    noteKind: PRIVATE_NOTE_KIND,
    nullifier: input.nullifier,
  });
}

export function paymentLinkTransferFields(linkGeneration: boolean): {
  paymentLinkTransfer?: true;
} {
  if (!linkGeneration) {
    return {};
  }
  return { paymentLinkTransfer: true };
}

export function paymentAppOrigin(): string {
  if (globalThis.location === undefined) {
    return "";
  }
  return globalThis.location.origin;
}

export function paymentLinkToPassOn(input: {
  origin: string;
  linkId: string;
}): string {
  const origin = input.origin.replace(/\/$/u, "");
  return `${origin}/payment-links/${input.linkId}`;
}

export async function submitTransferBesidePaymentLink(
  input: SubmitBesidePaymentLinkInput,
): Promise<PaymentLinkTransferResult> {
  const submitted = await input.submitTransfer();
  if (!input.linkGeneration) {
    return { txId: submitted.txId };
  }
  if (input.registryStatus === "unregistered") {
    return createEscrowLinkAfterSubmit(input, submitted);
  }
  if (input.registryStatus !== "registered") {
    return { txId: submitted.txId };
  }
  const sealed = await input.readSealedPrivateNote();
  const created = await input.createPaymentLink({
    accountAddress: input.accountAddress,
    ...sealed,
  });
  rememberCreatedOutgoingRecord({
    store: input.outgoingRecords,
    linkId: created.linkId,
    accountAddress: input.accountAddress,
    amount: input.amount,
    asset: input.asset,
    nullifier: submitted.nullifier,
  });
  return {
    txId: submitted.txId,
    paymentLink: paymentLinkToPassOn({
      origin: input.appOrigin,
      linkId: created.linkId,
    }),
  };
}

export {type SealedPrivateNote} from "@/shared/lib/payment-link/sealed-private-note";