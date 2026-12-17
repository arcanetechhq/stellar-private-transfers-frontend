import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

export type ResolvedInvoicePayment = {
  paymentLinkId: string;
  invoiceId: string;
  revealedAccountAddress?: string;
};

export async function resolveInvoicePaymentByCommitment(input: {
  commitment: string;
  apiBaseUrl?: string;
  fetchPaymentLink?: typeof fetch;
}): Promise<ResolvedInvoicePayment | undefined> {
  const commitment = input.commitment.trim().toLowerCase();
  if (!commitment) {
    return undefined;
  }
  const apiBaseUrl = input.apiBaseUrl ?? getRequiredApiBaseUrl();
  const fetchFn = input.fetchPaymentLink ?? fetch;
  const response = await fetchFn(`${apiBaseUrl}/payment-links/resolve-commitment`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ commitment }),
  });
  if (!response.ok) {
    return undefined;
  }
  const body = JSON.parse(await response.text()) as {
    paymentLinkId?: unknown;
    invoiceId?: unknown;
    revealedAccountAddress?: unknown;
  };
  if (
    typeof body.paymentLinkId !== "string" ||
    body.paymentLinkId.length === 0 ||
    typeof body.invoiceId !== "string" ||
    body.invoiceId.length === 0
  ) {
    return undefined;
  }
  return {
    paymentLinkId: body.paymentLinkId,
    invoiceId: body.invoiceId,
    ...(typeof body.revealedAccountAddress === "string" &&
    body.revealedAccountAddress.length > 0
      ? { revealedAccountAddress: body.revealedAccountAddress }
      : {}),
  };
}
