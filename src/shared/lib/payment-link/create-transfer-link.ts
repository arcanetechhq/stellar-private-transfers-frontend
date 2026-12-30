import type { OutgoingRecordStore } from "./outgoing-record";
import { paymentLinkToPassOn } from "./payment-app-origin";
import { PRIVATE_NOTE_KIND } from "./payment-link-kinds";
import type { SealedPrivateNote } from "./sealed-private-note";

export type EscrowTransferNote = {
  accountAddress: string;
  nonce: string;
  transactionId: string;
};

type LinkedTransfer = {
  accountAddress: string;
  appOrigin: string;
};

export async function createEscrowTransferLink(
  input: LinkedTransfer & {
    txId: string;
    escrowNonce: string | undefined;
    createEscrowPaymentLink:
      | ((note: EscrowTransferNote) => Promise<{ linkId: string }>)
      | undefined;
  },
): Promise<string> {
  const nonce = input.escrowNonce?.trim() ?? "";
  if (!nonce || !input.createEscrowPaymentLink) {
    throw new Error("The payment link was not created.");
  }
  const { linkId } = await input.createEscrowPaymentLink({
    accountAddress: input.accountAddress,
    nonce,
    transactionId: input.txId,
  });
  return paymentLinkToPassOn({ origin: input.appOrigin, linkId });
}

type OutgoingTransfer = {
  accountAddress: string;
  amount?: string | undefined;
  asset?: string | undefined;
  nullifier?: string | undefined;
  outgoingRecords?: OutgoingRecordStore | undefined;
};

function rememberOutgoingRecord(
  input: OutgoingTransfer,
  created: { linkId: string; commitment: string },
): void {
  if (
    !input.outgoingRecords ||
    !input.amount ||
    !input.asset ||
    !input.nullifier
  ) {
    return;
  }
  try {
    input.outgoingRecords.remember({
      ...created,
      accountAddress: input.accountAddress,
      amount: input.amount,
      asset: input.asset,
      noteKind: PRIVATE_NOTE_KIND,
      nullifier: input.nullifier,
    });
  } catch (error: unknown) {
    console.error("Outgoing record was not stored:", error);
  }
}

export async function createPrivateTransferLink(
  input: LinkedTransfer &
    OutgoingTransfer & {
      readSealedPrivateNote: () => Promise<SealedPrivateNote>;
      createPaymentLink: (
        note: SealedPrivateNote & { accountAddress: string },
      ) => Promise<{ linkId: string }>;
    },
): Promise<string> {
  const sealed = await input.readSealedPrivateNote();
  const { linkId } = await input.createPaymentLink({
    accountAddress: input.accountAddress,
    ...sealed,
  });
  rememberOutgoingRecord(input, { linkId, commitment: sealed.commitment });
  return paymentLinkToPassOn({ origin: input.appOrigin, linkId });
}
