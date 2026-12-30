import type { SealedPrivateNote } from "./sealed-private-note";
import { ESCROW_NOTE_KIND, PRIVATE_NOTE_KIND } from "./payment-link-kinds";
import type { PrivatePaymentLinkRead } from "./payment-link-api";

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

function parsePrivateNote(
  body: Partial<SealedPrivateNote> & { kind?: unknown },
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
  return {
    known: true,
    kind: PRIVATE_NOTE_KIND,
    encryptedData: body.encryptedData,
    ephemeralX: body.ephemeralX,
    ephemeralY: body.ephemeralY,
    commitment: body.commitment,
  };
}

export function parsePaymentLinkRead(text: string): PrivatePaymentLinkRead {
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
