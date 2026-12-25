export type ReceiptCommitmentCheck = "matched" | "mismatched" | "absent";

export type ReceiptView =
  | { heading: "Unknown link" }
  | {
      heading: "Receipt";
      asset: string;
      amount: string;
      invoiceId: string;
      paymentLinkId: string;
      revealedAccountAddress?: string;
      addressWarning?: "not confirmed";
      showRead: false;
      showReceive: false;
      description?: undefined;
    };

export type OpenedInvoicePaymentNote = {
  asset: string;
  amount: string;
  invoiceId: string;
  paymentLinkId: string;
  revealedAccountAddress?: string;
  commitment: string;
  secret: string;
  nullifier: string;
};

export function receiptViewForViewer(input: {
  isOwner: boolean;
  opened?: OpenedInvoicePaymentNote;
  commitmentCheck: ReceiptCommitmentCheck;
  viewer: "payee" | "payer" | "stranger";
}): ReceiptView {
  if (!input.isOwner || !input.opened) {
    return { heading: "Unknown link" };
  }
  const revealed = input.opened.revealedAccountAddress;
  const warnOnReceipt =
    input.viewer === "payee" &&
    Boolean(revealed) &&
    input.commitmentCheck === "mismatched";
  return {
    heading: "Receipt",
    asset: input.opened.asset,
    amount: input.opened.amount,
    invoiceId: input.opened.invoiceId,
    paymentLinkId: input.opened.paymentLinkId,
    ...(revealed ? { revealedAccountAddress: revealed } : {}),
    ...(warnOnReceipt ? { addressWarning: "not confirmed" as const } : {}),
    showRead: false,
    showReceive: false,
  };
}

export function assessReceiptCommitment(input: {
  opened: OpenedInvoicePaymentNote;
  recomputeCommitment: (note: OpenedInvoicePaymentNote) => string;
}): ReceiptCommitmentCheck {
  const recomputed = input.recomputeCommitment(input.opened).trim().toLowerCase();
  const expected = input.opened.commitment.trim().toLowerCase();
  if (!recomputed || !expected) {
    return "absent";
  }
  return recomputed === expected ? "matched" : "mismatched";
}
