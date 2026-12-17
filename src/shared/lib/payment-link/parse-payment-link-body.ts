import type { SealedPrivateNote } from "./sealed-private-note";
import { ESCROW_NOTE_KIND, PRIVATE_NOTE_KIND } from "./payment-link-kinds";
import type {
  InvoiceReceiptFields,
  PrivatePaymentLinkRead,
} from "./payment-link-api";

function optionalNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function invoiceReceiptFields(body: {
  invoiceId?: unknown;
  revealedAccountAddress?: unknown;
  asset?: unknown;
  amount?: unknown;
}): InvoiceReceiptFields {
  const invoiceId = optionalNonEmptyString(body.invoiceId);
  const revealedAccountAddress = optionalNonEmptyString(
    body.revealedAccountAddress,
  );
  const asset = optionalNonEmptyString(body.asset);
  const amount = optionalNonEmptyString(body.amount);
  return {
    ...(invoiceId ? { invoiceId } : {}),
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
    ...(asset ? { asset } : {}),
    ...(amount ? { amount } : {}),
  };
}

function parseEscrowNote(body: {
  nonce?: unknown;
  transactionId?: unknown;
  invoiceId?: unknown;
  revealedAccountAddress?: unknown;
  asset?: unknown;
  amount?: unknown;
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
    ...invoiceReceiptFields(body),
  };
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
  return {
    known: true,
    kind: PRIVATE_NOTE_KIND,
    encryptedData: body.encryptedData,
    ephemeralX: body.ephemeralX,
    ephemeralY: body.ephemeralY,
    commitment: body.commitment,
    ...invoiceReceiptFields(body),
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
