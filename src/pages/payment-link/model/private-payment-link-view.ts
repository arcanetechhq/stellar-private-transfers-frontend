import {
  ESCROW_NOTE_KIND,
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";

export type PrivatePaymentLinkView = {
  heading: typeof PRIVATE_NOTE_KIND | typeof ESCROW_NOTE_KIND | "Unknown link";
  encryptedData?: string;
  nonce?: string;
  transactionId?: string;
};

export function privatePaymentLinkView(
  read: PrivatePaymentLinkRead,
): PrivatePaymentLinkView {
  if (!read.known) {
    return { heading: "Unknown link" };
  }
  if (read.kind === ESCROW_NOTE_KIND) {
    return {
      heading: read.kind,
      nonce: read.nonce,
      transactionId: read.transactionId,
    };
  }
  return {
    heading: read.kind,
    encryptedData: read.encryptedData,
  };
}

export async function readPaymentLinkForViewer(input: {
  privateAddress?: string;
  readOwned: () => Promise<PrivatePaymentLinkRead>;
}): Promise<PrivatePaymentLinkView> {
  if (!input.privateAddress) {
    return privatePaymentLinkView({ known: false });
  }
  return privatePaymentLinkView(await input.readOwned());
}
