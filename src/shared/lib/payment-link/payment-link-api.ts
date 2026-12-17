import type { SealedPrivateNote } from "./sealed-private-note";

export const PRIVATE_NOTE_KIND = "private note";
export const ESCROW_NOTE_KIND = "escrow note";

export type EscrowPaymentLinkNote = {
  nonce: string;
  transactionId: string;
};

export type PrivatePaymentLinkRead =
  | { known: false }
  | ({
      known: true;
      kind: typeof PRIVATE_NOTE_KIND;
      invoiceId?: string;
      revealedAccountAddress?: string;
      asset?: string;
      amount?: string;
    } & SealedPrivateNote)
  | ({
      known: true;
      kind: typeof ESCROW_NOTE_KIND;
    } & EscrowPaymentLinkNote);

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
  fetchPaymentLink?: PaymentLinkFetch;
};

type ReadPrivatePaymentLinkInput = {
  apiBaseUrl: string;
  linkId: string;
  accountAddress: string;
  privateAddress: string;
  signature: string;
  time: string;
  fetchPaymentLink?: PaymentLinkFetch;
};

function paymentLinkFetch(fetchPaymentLink?: PaymentLinkFetch): PaymentLinkFetch {
  return fetchPaymentLink ?? fetch;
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
  fetchPaymentLink?: PaymentLinkFetch;
}): Promise<{ linkId: string }> {
  const response = await paymentLinkFetch(input.fetchPaymentLink)(
    `${input.apiBaseUrl}/api/payment-links`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.accountAddress,
        nonce: input.nonce,
        transactionId: input.transactionId,
      }),
    },
  );
  return readCreatedLinkId(response);
}

export async function postPrivatePaymentLink(
  input: CreatePrivatePaymentLinkInput,
): Promise<{ linkId: string }> {
  const response = await paymentLinkFetch(input.fetchPaymentLink)(
    `${input.apiBaseUrl}/api/payment-links`,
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
    `${input.apiBaseUrl}/api/payment-links/${encodeURIComponent(input.linkId)}`,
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

function parsePaymentLinkRead(text: string): PrivatePaymentLinkRead {
  try {
    const body = JSON.parse(text) as {
      kind?: unknown;
      nonce?: unknown;
      transactionId?: unknown;
    } & Partial<SealedPrivateNote>;
    if (body.kind === ESCROW_NOTE_KIND) {
      return parseEscrowNote(body);
    }
    return parsePrivateNote(body);
  } catch {
    return { known: false };
  }
}

function parseEscrowNote(body: {
  nonce?: unknown;
  transactionId?: unknown;
}): PrivatePaymentLinkRead {
  if (typeof body.nonce !== "string" || typeof body.transactionId !== "string") {
    return { known: false };
  }
  if (!body.nonce || !body.transactionId) {
    return { known: false };
  }
  return {
    known: true,
    kind: ESCROW_NOTE_KIND,
    nonce: body.nonce,
    transactionId: body.transactionId,
  };
}

function optionalNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function parsePrivateNote(
  body: Partial<SealedPrivateNote> & {
    kind?: unknown;
    invoiceId?: unknown;
    revealedAccountAddress?: unknown;
    asset?: unknown;
    amount?: unknown;
  },
): PrivatePaymentLinkRead {
  if (
    body.kind !== PRIVATE_NOTE_KIND ||
    !body.encryptedData ||
    !body.ephemeralX ||
    !body.ephemeralY ||
    !body.commitment
  ) {
    return { known: false };
  }
  const invoiceId = optionalNonEmptyString(body.invoiceId);
  const revealedAccountAddress = optionalNonEmptyString(
    body.revealedAccountAddress,
  );
  const asset = optionalNonEmptyString(body.asset);
  const amount = optionalNonEmptyString(body.amount);
  return {
    known: true,
    kind: PRIVATE_NOTE_KIND,
    encryptedData: body.encryptedData,
    ephemeralX: body.ephemeralX,
    ephemeralY: body.ephemeralY,
    commitment: body.commitment,
    ...(invoiceId ? { invoiceId } : {}),
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
    ...(asset ? { asset } : {}),
    ...(amount ? { amount } : {}),
  };
}

export async function readOwnedPrivatePaymentLink(input: {
  linkId: string;
  accountAddress: string;
  privateAddress: string;
  apiBaseUrl: string;
  sign: (message: string) => Promise<string>;
  now?: () => Date;
  fetchPaymentLink?: PaymentLinkFetch;
}): Promise<PrivatePaymentLinkRead> {
  const time = (input.now ?? (() => new Date()))().toISOString();
  const signature = await input.sign(
    paymentLinkProofMessage({
      linkId: input.linkId,
      privateAddress: input.privateAddress,
      accountAddress: input.accountAddress,
      time,
    }),
  );
  return postPrivatePaymentLinkRead({
    apiBaseUrl: input.apiBaseUrl,
    linkId: input.linkId,
    accountAddress: input.accountAddress,
    privateAddress: input.privateAddress,
    signature,
    time,
    fetchPaymentLink: input.fetchPaymentLink,
  });
}
