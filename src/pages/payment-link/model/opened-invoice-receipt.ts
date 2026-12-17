import {
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import type { OpenedInvoicePaymentNote } from "@/shared/lib/invoice/receipt-view";

export function openedInvoiceReceiptFromRead(input: {
  linkId: string;
  read: PrivatePaymentLinkRead;
  decrypted?: {
    secret: string;
    nullifier: string;
    commitment: string;
  };
}): OpenedInvoicePaymentNote | undefined {
  if (!input.read.known || input.read.kind !== PRIVATE_NOTE_KIND) {
    return undefined;
  }
  if (!input.read.invoiceId || !input.read.asset || !input.read.amount) {
    return undefined;
  }
  return {
    asset: input.read.asset,
    amount: input.read.amount,
    invoiceId: input.read.invoiceId,
    paymentLinkId: input.linkId,
    ...(input.read.revealedAccountAddress
      ? { revealedAccountAddress: input.read.revealedAccountAddress }
      : {}),
    commitment: input.decrypted?.commitment ?? input.read.commitment,
    secret: input.decrypted?.secret ?? "",
    nullifier: input.decrypted?.nullifier ?? "",
  };
}
