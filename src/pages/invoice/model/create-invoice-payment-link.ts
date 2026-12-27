import {
  ESCROW_NOTE_KIND,
  PRIVATE_NOTE_KIND,
  type InvoicePayerBindingFields,
} from "@/shared/lib/payment-link/payment-link-api";
import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  paymentLinkToPassOn,
  paymentLinkTransferFields,
} from "@/shared/lib/payment-link/payment-app-origin";
import type { InvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import { invoicePaymentLinkBinding } from "./invoice-payment-link-binding";
import type { InvoicePaymentNoteUserData } from "./invoice-payment-note-user-data";

export type InvoiceEscrowPaymentLinkNote = {
  accountAddress: string;
  nonce: string;
  transactionId: string;
  linkId?: string;
  invoiceId?: string;
  asset?: string;
  amount?: string;
  revealedAccountAddress?: string;
} & InvoicePayerBindingFields;

export type CreateInvoicePaymentLinkInput = {
  invoiceId: string;
  payeeAccountAddress: string;
  amount: string;
  asset: string;
  appOrigin: string;
  nullifier: string;
  userData: InvoicePaymentNoteUserData;
  sealedNote: SealedPrivateNote;
  createPaymentLink: (
    note: SealedPrivateNote & {
      accountAddress: string;
      linkId: string;
      invoiceId: string;
      revealedAccountAddress?: string;
      asset: string;
      amount: string;
      transactionId?: string;
    } & InvoicePayerBindingFields,
  ) => Promise<{ linkId: string }>;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
  transactionId?: string;
};

export type CreateInvoiceEscrowPaymentLinkInput = {
  invoiceId: string;
  payeeAccountAddress: string;
  amount: string;
  asset: string;
  appOrigin: string;
  nonce: string;
  transactionId: string;
  userData: InvoicePaymentNoteUserData;
  createEscrowPaymentLink: (
    note: InvoiceEscrowPaymentLinkNote,
  ) => Promise<{ linkId: string }>;
  outgoingRecords?: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
};

export type CreateInvoicePaymentLinkResult = {
  linkId: string;
  paymentLinkUrl: string;
  paymentLinkTransferMark: ReturnType<typeof paymentLinkTransferFields>;
};

function rememberInvoiceOutgoing(input: {
  invoiceId: string;
  linkId: string;
  paymentLinkUrl: string;
  amount: string;
  asset: string;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
}): void {
  input.invoiceOutgoing.remember({
    invoiceId: input.invoiceId,
    linkId: input.linkId,
    paymentLinkUrl: input.paymentLinkUrl,
    amount: input.amount,
    asset: input.asset,
  });
}

export async function createInvoicePaymentLinkAfterOrdinaryTransfer(
  input: CreateInvoicePaymentLinkInput,
): Promise<CreateInvoicePaymentLinkResult> {
  const created = await input.createPaymentLink({
    accountAddress: input.payeeAccountAddress,
    linkId: input.userData.paymentLinkId,
    invoiceId: input.invoiceId,
    asset: input.asset,
    amount: input.amount,
    ...(input.transactionId ? { transactionId: input.transactionId } : {}),
    ...(input.userData.revealedAccountAddress
      ? { revealedAccountAddress: input.userData.revealedAccountAddress }
      : {}),
    ...invoicePaymentLinkBinding({
      invoiceId: input.invoiceId,
      revealedAccountAddress: input.userData.revealedAccountAddress,
    }),
    ...input.sealedNote,
  });
  const paymentLinkUrl = paymentLinkToPassOn({
    origin: input.appOrigin,
    linkId: created.linkId,
  });
  input.outgoingRecords.remember({
    linkId: created.linkId,
    accountAddress: input.payeeAccountAddress,
    amount: input.amount,
    asset: input.asset,
    noteKind: PRIVATE_NOTE_KIND,
    nullifier: input.nullifier,
  });
  rememberInvoiceOutgoing({
    invoiceId: input.invoiceId,
    linkId: created.linkId,
    paymentLinkUrl,
    amount: input.amount,
    asset: input.asset,
    invoiceOutgoing: input.invoiceOutgoing,
  });
  return {
    linkId: created.linkId,
    paymentLinkUrl,
    paymentLinkTransferMark: paymentLinkTransferFields(false),
  };
}

export async function createInvoicePaymentLinkAfterEscrowSend(
  input: CreateInvoiceEscrowPaymentLinkInput,
): Promise<CreateInvoicePaymentLinkResult> {
  const created = await input.createEscrowPaymentLink({
    accountAddress: input.payeeAccountAddress,
    nonce: input.nonce,
    transactionId: input.transactionId,
    linkId: input.userData.paymentLinkId,
    invoiceId: input.invoiceId,
    asset: input.asset,
    amount: input.amount,
    ...(input.userData.revealedAccountAddress
      ? { revealedAccountAddress: input.userData.revealedAccountAddress }
      : {}),
    ...invoicePaymentLinkBinding({
      invoiceId: input.invoiceId,
      revealedAccountAddress: input.userData.revealedAccountAddress,
    }),
  });
  const paymentLinkUrl = paymentLinkToPassOn({
    origin: input.appOrigin,
    linkId: created.linkId,
  });
  input.outgoingRecords?.remember({
    linkId: created.linkId,
    accountAddress: input.payeeAccountAddress,
    amount: input.amount,
    asset: input.asset,
    noteKind: ESCROW_NOTE_KIND,
    nullifier: input.nonce,
  });
  rememberInvoiceOutgoing({
    invoiceId: input.invoiceId,
    linkId: created.linkId,
    paymentLinkUrl,
    amount: input.amount,
    asset: input.asset,
    invoiceOutgoing: input.invoiceOutgoing,
  });
  return {
    linkId: created.linkId,
    paymentLinkUrl,
    paymentLinkTransferMark: paymentLinkTransferFields(false),
  };
}

export async function presentInvoicePaymentLink(input: {
  create: () => Promise<CreateInvoicePaymentLinkResult>;
  maxAttempts?: number;
}): Promise<CreateInvoicePaymentLinkResult> {
  const maxAttempts = input.maxAttempts ?? Number.POSITIVE_INFINITY;
  let attempt = 0;
  let lastError: unknown;
  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      return await input.create();
    } catch (error: unknown) {
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("The payment link was not created.");
}
