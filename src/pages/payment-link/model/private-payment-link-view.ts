import {
  ESCROW_NOTE_KIND,
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import type { OutgoingRecord } from "@/shared/lib/payment-link/outgoing-record";

export type PrivatePaymentLinkView = {
  heading: typeof PRIVATE_NOTE_KIND | typeof ESCROW_NOTE_KIND | "Unknown link";
  encryptedData?: string;
  nonce?: string;
  transactionId?: string;
};

export type OutgoingRecordPage = {
  heading: "Outgoing record";
  accountAddress: string;
  amount: string;
  asset: string;
  noteKind: string;
  nullifierPresence: "on the network" | "not on the network";
};

export type PaymentLinkPageModel = PrivatePaymentLinkView | OutgoingRecordPage;

const NULLIFIER_ON_NETWORK = "on the network";
const NULLIFIER_NOT_ON_NETWORK = "not on the network";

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
  nullifierOnNetwork: boolean,
): OutgoingRecordPage {
  return {
    heading: "Outgoing record",
    accountAddress: record.accountAddress,
    amount: record.amount,
    asset: record.asset,
    noteKind: record.noteKind,
    nullifierPresence: nullifierOnNetwork
      ? NULLIFIER_ON_NETWORK
      : NULLIFIER_NOT_ON_NETWORK,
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

export async function paymentLinkPageAfterRead(input: {
  read: PrivatePaymentLinkRead;
  outgoingRecord?: OutgoingRecord;
  lookupNullifier: (nullifier: string) => Promise<boolean>;
}): Promise<PaymentLinkPageModel> {
  if (input.read.known || !input.outgoingRecord) {
    return privatePaymentLinkView(input.read);
  }
  const onNetwork = await nullifierIsOnNetwork({
    nullifier: input.outgoingRecord.nullifier,
    lookupNullifier: input.lookupNullifier,
  });
  return outgoingRecordPage(input.outgoingRecord, onNetwork);
}
