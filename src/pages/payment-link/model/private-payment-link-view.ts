import {
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";

export type PrivatePaymentLinkView = {
  heading: typeof PRIVATE_NOTE_KIND | "Unknown link";
  encryptedData?: string;
};

export function privatePaymentLinkView(
  read: PrivatePaymentLinkRead,
): PrivatePaymentLinkView {
  if (!read.known) {
    return { heading: "Unknown link" };
  }
  return {
    heading: read.kind,
    encryptedData: read.encryptedData,
  };
}
