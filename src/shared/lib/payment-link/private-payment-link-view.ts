import {
  ESCROW_NOTE_KIND,
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import type { OutgoingRecord } from "@/shared/lib/payment-link/outgoing-record";
import type { InvoicePaymentCheck } from "@/shared/lib/invoice/invoice-payment-check";
import {
  assessReceiptCommitment,
  receiptViewForViewer,
  type OpenedInvoicePaymentNote,
  type ReceiptView,
} from "@/shared/lib/invoice/receipt-view";

export type PrivatePaymentLinkView = {
  heading: typeof PRIVATE_NOTE_KIND | typeof ESCROW_NOTE_KIND | "Unknown link";
  encryptedData?: string;
  nonce?: string;
  transactionId?: string;
};

export type InvoiceReceiptPage = Extract<
  ReceiptView,
  { heading: "Receipt" }
> & {
  spent: boolean;
  payment: InvoicePaymentCheck | { status: "file" };
};

export type OutgoingRecordPage = {
  heading: "Outgoing record";
  accountAddress: string;
  amount: string;
  asset: string;
  spent: boolean;
};

export type PaymentLinkPageModel =
  | PrivatePaymentLinkView
  | OutgoingRecordPage
  | InvoiceReceiptPage
  | { heading: "Unknown link" };

export function privatePaymentLinkView(
  read: PrivatePaymentLinkRead,
): PrivatePaymentLinkView {
  if (!read.known) {
    return { heading: "Unknown link" };
  }
  if (read.kind === ESCROW_NOTE_KIND) {
    return {
      heading: read.kind,
      nonce: read.nonce,
      transactionId: read.transactionId,
    };
  }
  return {
    heading: read.kind,
    encryptedData: read.encryptedData,
  };
}

export async function readPaymentLinkForViewer(input: {
  privateAddress?: string;
  readOwned: () => Promise<PrivatePaymentLinkRead>;
}): Promise<PrivatePaymentLinkView> {
  if (!input.privateAddress) {
    return privatePaymentLinkView({ known: false });
  }
  return privatePaymentLinkView(await input.readOwned());
}

function outgoingRecordPage(
  record: OutgoingRecord,
  spent: boolean,
): OutgoingRecordPage {
  return {
    heading: "Outgoing record",
    accountAddress: record.accountAddress,
    amount: record.amount,
    asset: record.asset,
    spent,
  };
}

async function nullifierIsOnNetwork(input: {
  nullifier: string;
  lookupNullifier: (nullifier: string) => Promise<boolean>;
}): Promise<boolean> {
  try {
    return await input.lookupNullifier(input.nullifier);
  } catch {
    return false;
  }
}

function invoiceReceiptPage(input: {
  read: Extract<PrivatePaymentLinkRead, { known: true }>;
  openedInvoicePayment: OpenedInvoicePaymentNote;
  recomputeCommitment?: (note: OpenedInvoicePaymentNote) => string;
  viewer?: "payee" | "payer" | "stranger";
}): Extract<ReceiptView, { heading: "Receipt" }> | undefined {
  if (
    !input.read.invoiceId ||
    (input.read.kind !== PRIVATE_NOTE_KIND &&
      input.read.kind !== ESCROW_NOTE_KIND)
  ) {
    return undefined;
  }
  let commitmentCheck: "matched" | "mismatched" | "absent" = "matched";
  if (input.read.kind === ESCROW_NOTE_KIND) {
    commitmentCheck = "absent";
  } else if (input.recomputeCommitment) {
    commitmentCheck = assessReceiptCommitment({
      opened: input.openedInvoicePayment,
      recomputeCommitment: input.recomputeCommitment,
    });
  }
  const view = receiptViewForViewer({
    isOwner: true,
    opened: input.openedInvoicePayment,
    commitmentCheck,
    viewer: input.viewer ?? "payee",
  });
  return view.heading === "Receipt" ? view : undefined;
}

export async function paymentLinkPageAfterRead(input: {
  read: PrivatePaymentLinkRead;
  outgoingRecord?: OutgoingRecord;
  lookupNullifier: (nullifier: string) => Promise<boolean>;
  openedInvoicePayment?: OpenedInvoicePaymentNote;
  payment?: InvoicePaymentCheck;
  recomputeCommitment?: (note: OpenedInvoicePaymentNote) => string;
  viewer?: "payee" | "payer" | "stranger";
}): Promise<PaymentLinkPageModel> {
  if (input.read.known && input.openedInvoicePayment) {
    const receipt = invoiceReceiptPage({
      read: input.read,
      openedInvoicePayment: input.openedInvoicePayment,
      recomputeCommitment: input.recomputeCommitment,
      viewer: input.viewer,
    });
    if (receipt) {
      const nullifier = input.openedInvoicePayment.nullifier.trim();
      const spent = nullifier
        ? await nullifierIsOnNetwork({
            nullifier,
            lookupNullifier: input.lookupNullifier,
          })
        : false;
      return {
        ...receipt,
        spent,
        payment: input.payment ?? { status: "unchecked" },
      };
    }
  }
  if (input.read.known || !input.outgoingRecord) {
    return privatePaymentLinkView(input.read);
  }
  const spent = await nullifierIsOnNetwork({
    nullifier: input.outgoingRecord.nullifier,
    lookupNullifier: input.lookupNullifier,
  });
  return outgoingRecordPage(input.outgoingRecord, spent);
}
