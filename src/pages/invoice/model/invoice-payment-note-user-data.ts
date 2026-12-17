export type InvoicePaymentNoteUserData = {
  invoiceId: string;
  paymentLinkId: string;
  revealedAccountAddress?: string;
};

export function encodeInvoicePaymentNoteUserData(
  data: InvoicePaymentNoteUserData,
): string {
  const payload: Record<string, string> = {
    invoiceId: data.invoiceId,
    paymentLinkId: data.paymentLinkId,
  };
  if (data.revealedAccountAddress) {
    payload.revealedAccountAddress = data.revealedAccountAddress;
  }
  return JSON.stringify(payload);
}

export function decodeInvoicePaymentNoteUserData(
  raw: string,
): InvoicePaymentNoteUserData | undefined {
  try {
    const parsed = JSON.parse(raw) as {
      invoiceId?: unknown;
      paymentLinkId?: unknown;
      revealedAccountAddress?: unknown;
    };
    if (
      typeof parsed.invoiceId !== "string" ||
      parsed.invoiceId.length === 0 ||
      typeof parsed.paymentLinkId !== "string" ||
      parsed.paymentLinkId.length === 0
    ) {
      return undefined;
    }
    if (
      parsed.revealedAccountAddress !== undefined &&
      typeof parsed.revealedAccountAddress !== "string"
    ) {
      return undefined;
    }
    return {
      invoiceId: parsed.invoiceId,
      paymentLinkId: parsed.paymentLinkId,
      ...(typeof parsed.revealedAccountAddress === "string" &&
      parsed.revealedAccountAddress.length > 0
        ? { revealedAccountAddress: parsed.revealedAccountAddress }
        : {}),
    };
  } catch {
    return undefined;
  }
}
