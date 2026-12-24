export type IncomingInvoicePaymentLinks = {
  paymentLinkId: string;
  invoiceId: string;
  revealedAccountAddress?: string;
};

export type IncomingInvoicePaymentLookup =
  | { kind: "links"; links: IncomingInvoicePaymentLinks }
  | { kind: "none" }
  | { kind: "retry" };

export async function resolveIncomingInvoicePayment(parameters: {
  commitmentHex: string;
  noteUserData?: string;
  publicKey: string;
  privateAddress: string;
}): Promise<IncomingInvoicePaymentLookup> {
  const { invoicePaymentLinksFromOpenedNoteUserData } =
    await import("@/shared/lib/invoice/invoice-payment-from-opened-note.js");
  const fromOpenedNote = invoicePaymentLinksFromOpenedNoteUserData(
    parameters.noteUserData,
  );
  if (fromOpenedNote) {
    return { kind: "links", links: fromOpenedNote };
  }
  if (!parameters.publicKey || !parameters.privateAddress) {
    return { kind: "retry" };
  }
  const { invoicePaymentLinksFromOwnedCommitment } =
    await import("@/shared/lib/invoice/invoice-payment-from-opened-note.js");
  const { readOwnedPrivatePaymentLink } =
    await import("@/shared/lib/payment-link/read-owned-payment-link.js");
  const { getRequiredApiBaseUrl } =
    await import("@/shared/stellar/stellar-network-environment.js");
  const { signPaymentLinkProof } =
    await import("@/shared/lib/payment-link/sign-payment-link-proof.js");
  try {
    const links = await invoicePaymentLinksFromOwnedCommitment({
      commitment: parameters.commitmentHex,
      readOwnedLink: (linkId) =>
        readOwnedPrivatePaymentLink({
          linkId,
          accountAddress: parameters.publicKey,
          privateAddress: parameters.privateAddress,
          apiBaseUrl: getRequiredApiBaseUrl(),
          sign: (message) =>
            signPaymentLinkProof({
              message,
              accountAddress: parameters.publicKey,
            }),
        }),
    });
    if (!links) {
      return { kind: "none" };
    }
    return { kind: "links", links };
  } catch {
    return { kind: "retry" };
  }
}
