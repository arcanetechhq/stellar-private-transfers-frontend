import type { SealedPrivateNote } from "./sealed-private-note";
import { ESCROW_NOTE_KIND, PRIVATE_NOTE_KIND } from "./payment-link-kinds";
import type {
  InvoiceReceiptFields,
  PrivatePaymentLinkRead,
} from "./payment-link-api";

function optionalNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

const RECEIPT_FIELD_KEYS = [
  "invoiceId",
  "revealedAccountAddress",
  "asset",
  "amount",
  "transactionId",
  "receiptCommitment",
  "passageId",
  "payerPrivateAddress",
  "payerBindingMessage",
  "payerBindingSignature",
] as const;

function invoiceReceiptFields(
  body: Record<string, unknown>,
): InvoiceReceiptFields {
  const fields: InvoiceReceiptFields = {};
  for (const key of RECEIPT_FIELD_KEYS) {
    const value = optionalNonEmptyString(body[key]);
    if (value) {
      fields[key] = value;
    }
  }
  return fields;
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
    ...invoiceReceiptFields(body as Record<string, unknown>),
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
    ...invoiceReceiptFields(body as Record<string, unknown>),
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
