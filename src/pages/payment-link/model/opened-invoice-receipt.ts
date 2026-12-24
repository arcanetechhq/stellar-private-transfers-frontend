import {
  ESCROW_NOTE_KIND,
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import type { OpenedInvoicePaymentNote } from "@/shared/lib/invoice/receipt-view";

type KnownRead = Extract<PrivatePaymentLinkRead, { known: true }>;
type ReceiptBase = Omit<
  OpenedInvoicePaymentNote,
  "commitment" | "secret" | "nullifier"
>;

function receiptBase(linkId: string, read: KnownRead): ReceiptBase | undefined {
  const { invoiceId, asset, amount, revealedAccountAddress } = read;
  if (!invoiceId || !asset || !amount) {
    return undefined;
  }
  return {
    asset,
    amount,
    invoiceId,
    paymentLinkId: linkId,
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
  };
}

function privateReceipt(input: {
  base: ReceiptBase;
  commitment: string;
  decrypted?: { secret: string; nullifier: string; commitment: string };
}): OpenedInvoicePaymentNote {
  const decrypted = input.decrypted;
  return {
    ...input.base,
    commitment: decrypted ? decrypted.commitment : input.commitment,
    secret: decrypted ? decrypted.secret : "",
    nullifier: decrypted ? decrypted.nullifier : "",
  };
}

export function openedInvoiceReceiptFromRead(input: {
  linkId: string;
  read: PrivatePaymentLinkRead;
  decrypted?: {
    secret: string;
    nullifier: string;
    commitment: string;
  };
}): OpenedInvoicePaymentNote | undefined {
  if (!input.read.known) {
    return undefined;
  }
  const base = receiptBase(input.linkId, input.read);
  if (!base) {
    return undefined;
  }
  if (input.read.kind === ESCROW_NOTE_KIND) {
    return { ...base, commitment: "", secret: "", nullifier: "" };
  }
  if (input.read.kind !== PRIVATE_NOTE_KIND) {
    return undefined;
  }
  return privateReceipt({
    base,
    commitment: input.read.commitment,
    decrypted: input.decrypted,
  });
}
