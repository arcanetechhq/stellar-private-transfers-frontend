import { PRIVATE_NOTE_KIND } from "@/shared/lib/payment-link/payment-link-api";
import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  paymentLinkToPassOn,
  paymentLinkTransferFields,
} from "@/pages/create-transfer/model/payment-link-transfer";
import type { InvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import type { InvoicePaymentNoteUserData } from "./invoice-payment-note-user-data";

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
    },
  ) => Promise<{ linkId: string }>;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
};

export type CreateInvoicePaymentLinkResult = {
  linkId: string;
  paymentLinkUrl: string;
  paymentLinkTransferMark: ReturnType<typeof paymentLinkTransferFields>;
};

export async function createInvoicePaymentLinkAfterOrdinaryTransfer(
  input: CreateInvoicePaymentLinkInput,
): Promise<CreateInvoicePaymentLinkResult> {
  const created = await input.createPaymentLink({
    accountAddress: input.payeeAccountAddress,
    linkId: input.userData.paymentLinkId,
    invoiceId: input.invoiceId,
    asset: input.asset,
    amount: input.amount,
    ...(input.userData.revealedAccountAddress
      ? { revealedAccountAddress: input.userData.revealedAccountAddress }
      : {}),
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
  input.invoiceOutgoing.remember({
    invoiceId: input.invoiceId,
    linkId: created.linkId,
    paymentLinkUrl,
    amount: input.amount,
    asset: input.asset,
  });
  return {
    linkId: created.linkId,
    paymentLinkUrl,
    paymentLinkTransferMark: paymentLinkTransferFields(false),
  };
}

export async function presentInvoicePaymentLink(input: {
  create: () => Promise<CreateInvoicePaymentLinkResult>;
}): Promise<CreateInvoicePaymentLinkResult> {
  return input.create();
}
