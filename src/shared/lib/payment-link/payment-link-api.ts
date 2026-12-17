import type { SealedPrivateNote } from "./sealed-private-note";

export const PRIVATE_NOTE_KIND = "private note";

export type PrivatePaymentLinkRead =
  | { known: false }
  | ({
      known: true;
      kind: typeof PRIVATE_NOTE_KIND;
    } & SealedPrivateNote);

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
      }),
    },
  );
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
  return parsePrivateNote(await response.text());
}

function parsePrivateNote(text: string): PrivatePaymentLinkRead {
  try {
    const body = JSON.parse(text) as Partial<SealedPrivateNote> & {
      kind?: unknown;
    };
    if (
      body.kind !== PRIVATE_NOTE_KIND ||
      !body.encryptedData ||
      !body.ephemeralX ||
      !body.ephemeralY ||
      !body.commitment
    ) {
      return { known: false };
    }
    return {
      known: true,
      kind: PRIVATE_NOTE_KIND,
      encryptedData: body.encryptedData,
      ephemeralX: body.ephemeralX,
      ephemeralY: body.ephemeralY,
      commitment: body.commitment,
    };
  } catch {
    return { known: false };
  }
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
