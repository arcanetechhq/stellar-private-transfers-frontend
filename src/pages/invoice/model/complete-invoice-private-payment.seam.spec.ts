import { createMemoryOutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import { initialAddressRevealChoice, setAddressRevealOn } from "./address-reveal-choice";
import { completeInvoicePrivatePayment } from "./complete-invoice-private-payment";
import { createMemoryInvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import type { InvoicePayGate } from "./invoice-pay-gate";

const INVOICE_ID = "invoice-1";
const LINK_ID = "aabb".repeat(16);
const PAYEE = "GPAYEEACCOUNTADDRESS00000000000000000000000000000000000";
const PAYER = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const ORIGIN = "https://pay.example";
const ASSET = "CASSET";
const READY_GATE: InvoicePayGate = { source: "private", canPay: true };
const SEALED = {
  encryptedData: "aa",
  ephemeralX: "11",
  ephemeralY: "22",
  commitment: "33",
};

async function expectSuccessfulPayPresentsTheLinkAndFreezesReveal(): Promise<void> {
  const noteUserDataSeen: string[] = [];
  const createCalls: unknown[] = [];
  const outgoing = createMemoryOutgoingRecordStore();
  const invoiceOutgoing = createMemoryInvoiceOutgoingPaymentsStore();

  const outcome = await completeInvoicePrivatePayment({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER,
    assetId: "USDC",
    assetTokenContract: ASSET,
    amountDisplay: 40,
    amount: "40",
    asset: ASSET,
    appOrigin: ORIGIN,
    reveal: initialAddressRevealChoice(),
    newLinkId: () => LINK_ID,
    fetchPayeeAccount: async () => PAYEE,
    submitOrdinaryTransfer: async (arguments_) => {
      noteUserDataSeen.push(arguments_.noteUserData);
      return {
        txId: "tx-1",
        recipientNullifier: "9001",
        recipientCommitment: SEALED.commitment,
      };
    },
    readSealedPrivateNote: async () => SEALED,
    createPaymentLink: async (note) => {
      createCalls.push(note);
      return { linkId: note.linkId };
    },
    outgoingRecords: outgoing,
    invoiceOutgoing,
  });

  expect(outcome).toEqual({
    kind: "link_presented",
    paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
    linkId: LINK_ID,
    reveal: { on: true, frozen: true },
    nextReveal: { on: true, frozen: false },
  });
  expect(noteUserDataSeen).toHaveLength(1);
  expect(noteUserDataSeen[0]).toContain(INVOICE_ID);
  expect(noteUserDataSeen[0]).toContain(LINK_ID);
  expect(noteUserDataSeen[0]).toContain(PAYER);
  expect(createCalls[0]).toMatchObject({
    linkId: LINK_ID,
    invoiceId: INVOICE_ID,
    revealedAccountAddress: PAYER,
  });
  expect(invoiceOutgoing.latestForInvoice(INVOICE_ID)?.paymentLinkUrl).toBe(
    `${ORIGIN}/payment-links/${LINK_ID}`,
  );
}

async function expectRevealOffOmitsTheAccountAddressFromTheNote(): Promise<void> {
  const noteUserDataSeen: string[] = [];
  await completeInvoicePrivatePayment({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER,
    assetId: "USDC",
    assetTokenContract: ASSET,
    amountDisplay: 40,
    amount: "40",
    asset: ASSET,
    appOrigin: ORIGIN,
    reveal: setAddressRevealOn(initialAddressRevealChoice(), false),
    newLinkId: () => LINK_ID,
    fetchPayeeAccount: async () => PAYEE,
    submitOrdinaryTransfer: async (arguments_) => {
      noteUserDataSeen.push(arguments_.noteUserData);
      return {
        txId: "tx-1",
        recipientNullifier: "9001",
        recipientCommitment: SEALED.commitment,
      };
    },
    readSealedPrivateNote: async () => SEALED,
    createPaymentLink: async (note) => ({ linkId: note.linkId }),
    outgoingRecords: createMemoryOutgoingRecordStore(),
    invoiceOutgoing: createMemoryInvoiceOutgoingPaymentsStore(),
  });
  expect(noteUserDataSeen[0]).not.toContain("revealedAccountAddress");
  expect(noteUserDataSeen[0]).not.toContain(PAYER);
}

async function expectAFailedTransferNeverCreatesAPaymentLink(): Promise<void> {
  let creates = 0;
  const outcome = await completeInvoicePrivatePayment({
    gate: READY_GATE,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER,
    assetId: "USDC",
    assetTokenContract: ASSET,
    amountDisplay: 40,
    amount: "40",
    asset: ASSET,
    appOrigin: ORIGIN,
    reveal: initialAddressRevealChoice(),
    newLinkId: () => LINK_ID,
    fetchPayeeAccount: async () => PAYEE,
    submitOrdinaryTransfer: async () => {
      throw new Error("user rejected");
    },
    readSealedPrivateNote: async () => SEALED,
    createPaymentLink: async () => {
      creates += 1;
      return { linkId: LINK_ID };
    },
    outgoingRecords: createMemoryOutgoingRecordStore(),
    invoiceOutgoing: createMemoryInvoiceOutgoingPaymentsStore(),
  });
  expect(outcome.kind).toBe("wallet_rejected");
  expect(creates).toBe(0);
}

describe("Seam: complete a private invoice payment with its receipt link", () => {
  it(
    "presents the payment link after a successful ordinary transfer and freezes reveal",
    expectSuccessfulPayPresentsTheLinkAndFreezesReveal,
  );
  it(
    "omits the account address from the note when reveal is off",
    expectRevealOffOmitsTheAccountAddressFromTheNote,
  );
  it(
    "does not create a payment link when the transfer never succeeds",
    expectAFailedTransferNeverCreatesAPaymentLink,
  );
});
