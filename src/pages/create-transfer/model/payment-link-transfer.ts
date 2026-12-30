import {
  createEscrowTransferLink,
  createPrivateTransferLink,
  type EscrowTransferNote,
} from "@/shared/lib/payment-link/create-transfer-link";
import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  isRecipientRegistryReadyToSend,
  type RecipientRegistryStatus,
} from "@/shared/lib/transfer/recipient-registry-status";

export {
  paymentAppOrigin,
  paymentLinkToPassOn,
} from "@/shared/lib/payment-link/payment-app-origin";

export type PaymentLinkTransferResult = {
  txId: string;
  paymentLink?: string;
  retryPaymentLink?: () => Promise<string>;
};

export type EscrowPaymentLinkNote = EscrowTransferNote;

type SubmittedTransfer = {
  txId: string;
  escrowNonce?: string;
  nullifier?: string;
};

type SubmitBesidePaymentLinkInput = {
  linkGeneration: boolean;
  registryStatus: RecipientRegistryStatus;
  accountAddress: string;
  appOrigin: string;
  amount?: string;
  asset?: string;
  outgoingRecords?: OutgoingRecordStore;
  submitTransfer: () => Promise<SubmittedTransfer>;
  readSealedPrivateNote: () => Promise<SealedPrivateNote>;
  createPaymentLink: (
    note: SealedPrivateNote & { accountAddress: string },
  ) => Promise<{ linkId: string }>;
  createEscrowPaymentLink?: (
    note: EscrowPaymentLinkNote,
  ) => Promise<{ linkId: string }>;
};

// NOTE: Once the transfer is submitted the money is gone. A failed link must not look like a failed transfer, or the sender pays twice. The server returns the same link for the same note, so creating it again is safe.
export async function submitTransferBesidePaymentLink(
  input: SubmitBesidePaymentLinkInput,
): Promise<PaymentLinkTransferResult> {
  const submitted = await input.submitTransfer();
  const { txId } = submitted;
  if (
    !input.linkGeneration ||
    !isRecipientRegistryReadyToSend(input.registryStatus)
  ) {
    return { txId };
  }
  const createLink = () =>
    input.registryStatus === "unregistered"
      ? createEscrowTransferLink({
          accountAddress: input.accountAddress,
          appOrigin: input.appOrigin,
          txId,
          escrowNonce: submitted.escrowNonce,
          createEscrowPaymentLink: input.createEscrowPaymentLink,
        })
      : createPrivateTransferLink({ ...input, ...submitted });
  try {
    return { txId, paymentLink: await createLink() };
  } catch (error: unknown) {
    console.error("Payment link was not created:", error);
    return { txId, retryPaymentLink: createLink };
  }
}

export { type SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
