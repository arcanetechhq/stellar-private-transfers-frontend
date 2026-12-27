import type { SealedPrivateNote } from "./sealed-private-note";
import { parsePaymentLinkRead } from "./parse-payment-link-body";
import { invoicePayerBindingFields } from "./invoice-payer-binding-fields";

export { ESCROW_NOTE_KIND, PRIVATE_NOTE_KIND } from "./payment-link-kinds";

export type EscrowPaymentLinkNote = {
  nonce: string;
  transactionId: string;
};

export type InvoicePayerBindingFields = {
  passageId?: string;
  payerPrivateAddress?: string;
  payerBindingMessage?: string;
  payerBindingSignature?: string;
};

export type InvoiceReceiptFields = {
  invoiceId?: string;
  revealedAccountAddress?: string;
  asset?: string;
  amount?: string;
  transactionId?: string;
  receiptCommitment?: string;
} & InvoicePayerBindingFields;

export type PrivatePaymentLinkRead =
  | { known: false }
  | ({
      known: true;
      kind: "private note";
    } & SealedPrivateNote &
      InvoiceReceiptFields)
  | ({
      known: true;
      kind: "escrow note";
    } & EscrowPaymentLinkNote &
      InvoiceReceiptFields);

export type PaymentLinkFetch = (
  url: string,
  init: {
    method: "POST";
    headers: { "content-type": "application/json" };
    body: string;
  },
) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

type CreatePrivatePaymentLinkInput = SealedPrivateNote & {
  apiBaseUrl: string;
  accountAddress: string;
  linkId?: string;
  invoiceId?: string;
  revealedAccountAddress?: string;
  asset?: string;
  amount?: string;
  transactionId?: string;
  fetchPaymentLink?: PaymentLinkFetch;
} & InvoicePayerBindingFields;

type ReadPrivatePaymentLinkInput = {
  apiBaseUrl: string;
  linkId: string;
  accountAddress: string;
  privateAddress: string;
  signature: string;
  time: string;
  fetchPaymentLink?: PaymentLinkFetch;
};

function paymentLinkFetch(fetchImpl?: PaymentLinkFetch): PaymentLinkFetch {
  return fetchImpl ?? fetch;
}

export function paymentLinkProofMessage(input: {
  linkId: string;
  privateAddress: string;
  accountAddress: string;
  time: string;
}): string {
  return [
    "payment link",
    input.linkId,
    input.privateAddress,
    input.accountAddress,
    input.time,
  ].join("\n");
}

export async function postEscrowPaymentLink(input: {
  apiBaseUrl: string;
  accountAddress: string;
  nonce: string;
  transactionId: string;
  linkId?: string;
  invoiceId?: string;
  revealedAccountAddress?: string;
  asset?: string;
  amount?: string;
  fetchPaymentLink?: PaymentLinkFetch;
} & InvoicePayerBindingFields): Promise<{ linkId: string }> {
  const response = await paymentLinkFetch(input.fetchPaymentLink)(
    `${input.apiBaseUrl}/payment-links`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.accountAddress,
        nonce: input.nonce,
        transactionId: input.transactionId,
        ...(input.linkId ? { linkId: input.linkId } : {}),
        ...(input.invoiceId ? { invoiceId: input.invoiceId } : {}),
        ...(input.revealedAccountAddress
          ? { revealedAccountAddress: input.revealedAccountAddress }
          : {}),
        ...(input.asset ? { asset: input.asset } : {}),
        ...(input.amount ? { amount: input.amount } : {}),
        ...invoicePayerBindingFields(input),
      }),
    },
  );
  return readCreatedLinkId(response);
}

export async function postPrivatePaymentLink(
  input: CreatePrivatePaymentLinkInput,
): Promise<{ linkId: string }> {
  const response = await paymentLinkFetch(input.fetchPaymentLink)(
    `${input.apiBaseUrl}/payment-links`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.accountAddress,
        encryptedData: input.encryptedData,
        ephemeralX: input.ephemeralX,
        ephemeralY: input.ephemeralY,
        commitment: input.commitment,
        ...(input.linkId ? { linkId: input.linkId } : {}),
        ...(input.invoiceId ? { invoiceId: input.invoiceId } : {}),
        ...(input.revealedAccountAddress
          ? { revealedAccountAddress: input.revealedAccountAddress }
          : {}),
        ...(input.asset ? { asset: input.asset } : {}),
        ...(input.amount ? { amount: input.amount } : {}),
        ...(input.transactionId ? { transactionId: input.transactionId } : {}),
        ...invoicePayerBindingFields(input),
      }),
    },
  );
  return readCreatedLinkId(response);
}

async function readCreatedLinkId(response: {
  ok: boolean;
  text: () => Promise<string>;
}): Promise<{ linkId: string }> {
  if (!response.ok) {
    throw new Error("The payment link was not created.");
  }
  const body = JSON.parse(await response.text()) as { linkId?: unknown };
  if (typeof body.linkId !== "string" || body.linkId.length === 0) {
    throw new Error("The payment link was not created.");
  }
  return { linkId: body.linkId };
}

export async function postPrivatePaymentLinkRead(
  input: ReadPrivatePaymentLinkInput,
): Promise<PrivatePaymentLinkRead> {
  const response = await paymentLinkFetch(input.fetchPaymentLink)(
    `${input.apiBaseUrl}/payment-links/${encodeURIComponent(input.linkId)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.accountAddress,
        privateAddress: input.privateAddress,
        signature: input.signature,
        time: input.time,
      }),
    },
  );
  if (!response.ok) {
    return { known: false };
  }
  return parsePaymentLinkRead(await response.text());
}

export { readOwnedPrivatePaymentLink } from "./read-owned-payment-link";
