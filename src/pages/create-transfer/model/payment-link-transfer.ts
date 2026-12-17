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
  submitTransfer: () => Promise<{ txId: string; escrowNonce?: string }>;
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
  return {
    txId: submitted.txId,
    paymentLink: paymentLinkToPassOn({
      origin: input.appOrigin,
      linkId: created.linkId,
    }),
  };
}

export {type SealedPrivateNote} from "@/shared/lib/payment-link/sealed-private-note";