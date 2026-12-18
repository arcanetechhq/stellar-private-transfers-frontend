import {
  decodeInvoicePaymentNoteUserData,
  type InvoicePaymentNoteUserData,
} from "./invoice-payment-note-user-data";

export type InvoicePaymentLinks = {
  paymentLinkId: string;
  invoiceId: string;
  revealedAccountAddress?: string;
};

export function invoicePaymentLinksFromOpenedNoteUserData(
  userData: string | undefined,
): InvoicePaymentLinks | undefined {
  if (!userData) {
    return undefined;
  }
  const decoded = decodeInvoicePaymentNoteUserData(userData);
  if (!decoded) {
    return undefined;
  }
  return invoicePaymentLinksFromDecoded(decoded);
}

export function invoicePaymentLinksFromDecoded(
  decoded: InvoicePaymentNoteUserData,
): InvoicePaymentLinks {
  return {
    paymentLinkId: decoded.paymentLinkId,
    invoiceId: decoded.invoiceId,
    ...(decoded.revealedAccountAddress
      ? { revealedAccountAddress: decoded.revealedAccountAddress }
      : {}),
  };
}

export async function invoicePaymentLinksFromOwnedCommitment(input: {
  commitment: string;
  readOwnedLink: (linkId: string) => Promise<
    | { known: false }
    | {
        known: true;
        invoiceId?: string;
        revealedAccountAddress?: string;
      }
  >;
}): Promise<InvoicePaymentLinks | undefined> {
  const linkId = input.commitment.trim().toLowerCase().replace(/^0x/u, "");
  if (!linkId) {
    return undefined;
  }
  const read = await input.readOwnedLink(linkId);
  if (!read.known || !read.invoiceId) {
    return undefined;
  }
  return {
    paymentLinkId: linkId,
    invoiceId: read.invoiceId,
    ...(read.revealedAccountAddress
      ? { revealedAccountAddress: read.revealedAccountAddress }
      : {}),
  };
}
