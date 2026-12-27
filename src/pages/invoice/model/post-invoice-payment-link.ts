import {
  postEscrowPaymentLink,
  postPrivatePaymentLink,
  type InvoicePayerBindingFields,
} from "@/shared/lib/payment-link/payment-link-api";
import { invoicePayerBindingFields } from "@/shared/lib/payment-link/invoice-payer-binding-fields";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import type { InvoiceEscrowPaymentLinkNote } from "./create-invoice-payment-link";

export async function postInvoicePrivatePaymentLink(
  note: SealedPrivateNote & {
    accountAddress: string;
    linkId: string;
    invoiceId: string;
    revealedAccountAddress?: string;
    asset: string;
    amount: string;
    transactionId?: string;
  } & InvoicePayerBindingFields,
): Promise<{ linkId: string }> {
  return postPrivatePaymentLink({
    apiBaseUrl: getRequiredApiBaseUrl(),
    accountAddress: note.accountAddress,
    encryptedData: note.encryptedData,
    ephemeralX: note.ephemeralX,
    ephemeralY: note.ephemeralY,
    commitment: note.commitment,
    linkId: note.linkId,
    invoiceId: note.invoiceId,
    asset: note.asset,
    amount: note.amount,
    ...(note.transactionId ? { transactionId: note.transactionId } : {}),
    ...(note.revealedAccountAddress
      ? { revealedAccountAddress: note.revealedAccountAddress }
      : {}),
    ...invoicePayerBindingFields(note),
  });
}

export async function postInvoiceEscrowPaymentLink(
  note: InvoiceEscrowPaymentLinkNote,
): Promise<{ linkId: string }> {
  return postEscrowPaymentLink({
    apiBaseUrl: getRequiredApiBaseUrl(),
    accountAddress: note.accountAddress,
    nonce: note.nonce,
    transactionId: note.transactionId,
    ...(note.linkId ? { linkId: note.linkId } : {}),
    ...(note.invoiceId ? { invoiceId: note.invoiceId } : {}),
    ...(note.asset ? { asset: note.asset } : {}),
    ...(note.amount ? { amount: note.amount } : {}),
    ...(note.revealedAccountAddress
      ? { revealedAccountAddress: note.revealedAccountAddress }
      : {}),
    ...invoicePayerBindingFields(note),
  });
}
